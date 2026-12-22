#!/usr/bin/env python3
"""
sync_resume_context.py
Contextual sync engine that reads `resume/main.tex` and keeps `src/data/site.ts`
aligned in the AIryan FC portfolio while preserving FUT/sports theming, ratings,
badges, portfolio-only entries, and TypeScript interfaces.

Runs 100% offline with zero external paid APIs.
"""

import json
import re
import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple

ROOT_DIR = Path(__file__).resolve().parent.parent
RESUME_TEX = ROOT_DIR / "resume" / "main.tex"
SITE_TS = ROOT_DIR / "src" / "data" / "site.ts"


def ts_str(value: str) -> str:
    """Safely encode a Python string as a TypeScript double-quoted string literal."""
    return json.dumps(value, ensure_ascii=False)


def clean_latex(text: str) -> str:
    """Strip common LaTeX formatting commands while retaining clean plain text."""
    # Remove full-line comments
    lines = [line for line in text.splitlines() if not line.strip().startswith("%")]
    text = "\n".join(lines)
    # Remove inline unescaped % comments
    text = re.sub(r"(?<!\\)%.*$", "", text, flags=re.MULTILINE)
    # Unescape common LaTeX symbols
    text = (
        text.replace(r"\&", "&")
        .replace(r"\%", "%")
        .replace(r"\$", "$")
        .replace(r"\_", "_")
        .replace(r"\#", "#")
        .replace(r"\quad", " ")
        .replace(r"~", " ")
        .replace("--", "–")
    )
    # Unwrap formatting commands (iterate to handle simple nesting)
    for _ in range(3):
        text = re.sub(r"\\href\{([^{}]+)\}\{([^{}]+)\}", r"\2", text)
        text = re.sub(r"\\textbf\{([^{}]+)\}", r"\1", text)
        text = re.sub(r"\\textit\{([^{}]+)\}", r"\1", text)
        text = re.sub(r"\\underline\{([^{}]+)\}", r"\1", text)
        text = re.sub(r"\\emph\{([^{}]+)\}", r"\1", text)
    text = re.sub(r"\\vspace\{[^}]*\}", "", text)
    text = re.sub(r"\\\\\[[^\]]*\]", " ", text)
    text = text.replace("\\\\", " ")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def extract_itemize_bullets(block: str) -> List[str]:
    """Extract cleaned bullet strings from a LaTeX itemize environment."""
    m = re.search(r"\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}", block)
    if not m:
        return []
    inner = m.group(1)
    parts = re.split(r"\\item\b", inner)[1:]
    bullets = []
    for part in parts:
        cleaned = clean_latex(part)
        if cleaned:
            bullets.append(cleaned)
    return bullets


def parse_latex_sections(tex_content: str) -> Dict[str, str]:
    """Split LaTeX document body into top-level \\section{...} blocks."""
    sections: Dict[str, str] = {}
    current_section: Optional[str] = None
    buffer: List[str] = []

    for line in tex_content.splitlines():
        stripped = line.strip()
        if stripped == r"\end{document}":
            break
        sec_match = re.match(r"\\section\*?\{([^}]+)\}", stripped, re.IGNORECASE)
        if sec_match:
            if current_section is not None:
                sections[current_section] = "\n".join(buffer)
            current_section = sec_match.group(1).strip()
            buffer = []
        elif current_section is not None:
            buffer.append(line)

    if current_section is not None:
        sections[current_section] = "\n".join(buffer)
    return sections


def parse_identity(tex_content: str) -> Dict[str, str]:
    """Extract contact email, phone, and profile links from the header."""
    identity: Dict[str, str] = {}
    doc_match = re.search(r"\\begin\{document\}([\s\S]*?)\\section", tex_content)
    header = doc_match.group(1) if doc_match else tex_content[:1500]

    email_m = re.search(r"\\href\{mailto:([^}]+)\}", header)
    if email_m:
        identity["email"] = email_m.group(1).strip()

    phone_m = re.search(r"(\+\d[\d\s-]{8,}\d)", header)
    if phone_m:
        identity["phone"] = re.sub(r"\s+", " ", phone_m.group(1).strip())

    for href, label in re.findall(r"\\href\{([^}]+)\}\{([^}]+)\}", header):
        lbl = label.strip().lower()
        if "linkedin" in lbl or "linkedin.com" in href.lower():
            identity["linkedin"] = href.strip()
        elif "github" in lbl or "github.com" in href.lower():
            identity["github"] = href.strip()
        elif "leetcode" in lbl or "leetcode.com" in href.lower():
            identity["leetcode"] = href.strip()

    return identity


def parse_education(raw: str) -> List[Dict[str, str]]:
    """Dynamically extract education entries (school name, CGPA, period) from LaTeX."""
    entries = []
    school_m = re.search(r"\\textbf\{([^{}]+)\}", raw)
    cgpa_m = re.search(r"CGPA:\s*(?:\\textbf\{)?([0-9.]+)\}?", raw, re.IGNORECASE)
    period_m = re.search(r"(\d{4}\s*(?:--|-|–)\s*(?:\d{4}|Present))", raw, re.IGNORECASE)
    if school_m and (cgpa_m or period_m):
        school_name = clean_latex(school_m.group(1)).split(",")[0].strip()
        entries.append(
            {
                "school_match": normalize_key(school_name),
                "cgpa": cgpa_m.group(1).strip() if cgpa_m else "",
                "period": clean_latex(period_m.group(1)) if period_m else "",
            }
        )
    return entries


def parse_publications(raw: str) -> List[Dict[str, str]]:
    """Extract publication title + URL pairs from \\section{Publications}."""
    pubs = []
    for href, raw_title in re.findall(r"\\href\{([^}]+)\}\{([^}]+)\}", raw):
        title_clean = clean_latex(raw_title)
        org = "Published"
        if " – " in title_clean:
            title_part, venue = title_clean.rsplit(" – ", 1)
            title_clean = title_part.strip()
            org = f"Published · {venue.strip()}"
        pubs.append({"title": title_clean, "org": org, "href": href.strip()})
    return pubs


def parse_experiences(raw: str) -> List[Dict[str, object]]:
    """Parse \\experience{club}{period}{title}{location} blocks + itemize bullets."""
    exp_pattern = re.compile(
        r"\\experience\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}",
        re.MULTILINE,
    )
    matches = list(exp_pattern.finditer(raw))
    results: List[Dict[str, object]] = []
    for i, m in enumerate(matches):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(raw)
        block = raw[m.end() : end]
        results.append(
            {
                "club": clean_latex(m.group(1)),
                "period": clean_latex(m.group(2)),
                "title": clean_latex(m.group(3)),
                "location": clean_latex(m.group(4)),
                "bullets": extract_itemize_bullets(block),
            }
        )
    return results


def parse_projects(raw: str) -> List[Dict[str, object]]:
    """Parse \\textbf{Title}\\hfill\\href{url}{GitHub} blocks + itemize bullets."""
    proj_pattern = re.compile(
        r"\\textbf\{([^{}]+)\}\s*\\hfill\s*\\href\{([^}]+)\}\{[^}]*\}",
        re.MULTILINE,
    )
    matches = list(proj_pattern.finditer(raw))
    results: List[Dict[str, object]] = []
    for i, m in enumerate(matches):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(raw)
        block = raw[m.end() : end]
        raw_title = clean_latex(m.group(1))
        # Use portion before "–" subtitle if present for clean card title
        short_title = raw_title.split(" – ")[0].strip()
        results.append(
            {
                "title": short_title,
                "full_title": raw_title,
                "repo": m.group(2).strip(),
                "bullets": extract_itemize_bullets(block),
            }
        )
    return results


def parse_skills(raw_skills: str) -> Dict[str, List[str]]:
    """Parse skills section into ordered {category: [items]}."""
    skills_map: Dict[str, List[str]] = {}
    # Match each \textbf{Category:} ... up to the next line break (\\) or end of string
    pattern = re.compile(
        r"\\textbf\{([^{}:]+):\s*\}\s*((?:(?!\\\\)[\s\S])+)",
        re.MULTILINE,
    )
    for match in pattern.finditer(raw_skills):
        category = clean_latex(match.group(1)).strip()
        items_str = clean_latex(match.group(2)).strip()
        items = [s.strip() for s in re.split(r",|\s*\|\s*", items_str) if s.strip()]
        if category and items:
            skills_map[category] = items
    return skills_map


def find_matching_bracket(text: str, open_idx: int, open_ch: str, close_ch: str) -> int:
    """Find matching closing bracket index while ignoring quoted strings."""
    depth = 0
    in_str: Optional[str] = None
    escaped = False
    for i in range(open_idx, len(text)):
        ch = text[i]
        if in_str:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_str:
                in_str = None
            continue
        if ch in ('"', "'", "`"):
            in_str = ch
        elif ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return i
    return -1


def normalize_url(url: str) -> str:
    return url.strip().rstrip("/").lower()


def normalize_key(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()


def sync_identity(site_content: str, identity: Dict[str, str]) -> Tuple[str, int]:
    """Update email, phone, github, linkedin, leetcode inside identity: { ... }."""
    changes = 0
    m = re.search(r"(\bidentity:\s*\{)", site_content)
    if not m:
        return site_content, 0
    open_idx = site_content.index("{", m.start())
    close_idx = find_matching_bracket(site_content, open_idx, "{", "}")
    if close_idx == -1:
        return site_content, 0

    block = site_content[open_idx : close_idx + 1]
    updated = block
    for field in ("email", "phone", "github", "linkedin", "leetcode"):
        if field not in identity:
            continue
        new_val = ts_str(identity[field])
        pat = re.compile(rf'(\b{field}:\s*)"[^"]*"')
        new_updated, n = pat.subn(lambda fm, v=new_val: f"{fm.group(1)}{v}", updated, count=1)
        if n and new_updated != updated:
            print(f"Updating identity.{field} -> {new_val}")
            updated = new_updated
            changes += 1

    if updated != block:
        site_content = site_content[:open_idx] + updated + site_content[close_idx + 1 :]
    return site_content, changes


def sync_education(site_content: str, edu_entries: List[Dict[str, str]]) -> Tuple[str, int]:
    """Dynamically sync CGPA and period for matching academy entries."""
    changes = 0
    m = re.search(r"(\bacademy:\s*\[)", site_content)
    if not m:
        return site_content, 0
    open_idx = site_content.index("[", m.start())
    close_idx = find_matching_bracket(site_content, open_idx, "[", "]")
    if close_idx == -1:
        return site_content, 0

    academy_arr = site_content[open_idx : close_idx + 1]
    spans: List[Tuple[int, int]] = []
    idx = 1
    while idx < len(academy_arr) - 1:
        nxt = academy_arr.find("{", idx)
        if nxt == -1:
            break
        end = find_matching_bracket(academy_arr, nxt, "{", "}")
        if end == -1:
            break
        spans.append((nxt, end))
        idx = end + 1

    new_arr = academy_arr
    for start, end in reversed(spans):
        entry = new_arr[start : end + 1]
        school_m = re.search(r'school:\s*"([^"]*)"', entry)
        if not school_m:
            continue
        school_key = normalize_key(school_m.group(1))
        for edu in edu_entries:
            if not edu["school_match"]:
                continue
            if edu["school_match"] not in school_key and school_key not in edu["school_match"]:
                continue
            updated = entry
            if edu.get("cgpa"):
                cgpa_pat = re.compile(r'(detail:\s*"[^"]*CGPA\s+)([0-9.]+)([^"]*")')
                cm = cgpa_pat.search(updated)
                if cm and cm.group(2) != edu["cgpa"]:
                    print(f"Updating {school_m.group(1)} CGPA: {cm.group(2)} -> {edu['cgpa']}")
                    updated = updated[: cm.start(2)] + edu["cgpa"] + updated[cm.end(2) :]
                    changes += 1
            if edu.get("period"):
                ppat = re.compile(r'(period:\s*")([^"]*)(")')
                pm = ppat.search(updated)
                if pm and pm.group(2) != edu["period"]:
                    print(f"Updating {school_m.group(1)} period: {pm.group(2)} -> {edu['period']}")
                    updated = updated[: pm.start(2)] + edu["period"] + updated[pm.end(2) :]
                    changes += 1
            if updated != entry:
                new_arr = new_arr[:start] + updated + new_arr[end + 1 :]
            break

    if new_arr != academy_arr:
        site_content = site_content[:open_idx] + new_arr + site_content[close_idx + 1 :]
    return site_content, changes


def sync_publications(site_content: str, pubs: List[Dict[str, str]]) -> Tuple[str, int]:
    """Ensure every publication in resume/main.tex exists in honours[] with current URL."""
    changes = 0
    m = re.search(r"(\bhonours:\s*\[)", site_content)
    if not m:
        return site_content, 0
    open_idx = site_content.index("[", m.start())
    close_idx = find_matching_bracket(site_content, open_idx, "[", "]")
    if close_idx == -1:
        return site_content, 0

    block = site_content[open_idx : close_idx + 1]
    updated = block
    for pub in pubs:
        if normalize_url(pub["href"]) in updated.lower():
            continue
        if normalize_key(pub["title"]) in normalize_key(updated):
            continue
        print(f"Adding publication to honours: {pub['title']}")
        entry = (
            "    {\n"
            '      icon: "📄",\n'
            f"      title: {ts_str(pub['title'])},\n"
            f"      org: {ts_str(pub['org'])},\n"
            f"      href: {ts_str(pub['href'])},\n"
            "    },\n"
        )
        insert_pos = updated.rfind("]")
        updated = updated[:insert_pos] + entry + "  " + updated[insert_pos:]
        changes += 1

    if updated != block:
        site_content = site_content[:open_idx] + updated + site_content[close_idx + 1 :]
    return site_content, changes


def format_bullets_ts(
    bullets: List[str], indent: str = "            ", close_indent: str = "          "
) -> str:
    return "\n" + "\n".join(f"{indent}{ts_str(b)}," for b in bullets) + "\n" + close_indent


def infer_project_stack(title: str, bullets: List[str], limit: int = 4) -> List[str]:
    """Infer tech stack tags from a new project's title and bullet text."""
    known_tech = [
        "Python", "FastAPI", "Flask", "Django", "React", "Next.js", "Vite",
        "TypeScript", "JavaScript", "Node.js", "PyTorch", "TensorFlow",
        "YOLOv8", "OpenCV", "LangChain", "LlamaIndex", "RAG", "vLLM",
        "SGLang", "LoRA", "Docker", "RunPod", "PostgreSQL", "MySQL",
        "SQLite", "Redis", "ChromaDB", "FAISS", "Hugging Face", "Gemini",
        "GPT-4o", "Multimodal AI", "Vision-Language", "Streamlit", "WebRTC",
        "scikit-learn", "MediaPipe",
    ]
    haystack = (title + " " + " ".join(bullets)).lower()
    found = []
    for tech in known_tech:
        if tech.lower() in haystack and tech not in found:
            found.append(tech)
        if len(found) >= limit:
            break
    return found if found else ["AI", "Python"]


def format_role_ts(role: Dict[str, object]) -> str:
    bullets = list(role.get("bullets") or [])
    bullets_code = "[" + format_bullets_ts(bullets) + "]" if bullets else "[]"
    return (
        "        {\n"
        f"          title: {ts_str(str(role['title']))},\n"
        f"          period: {ts_str(str(role.get('period') or ''))},\n"
        f"          bullets: {bullets_code},\n"
        "        },\n"
    )


def format_club_ts(club: str, location: str, period: str, roles: List[Dict[str, object]]) -> str:
    roles_code = "".join(format_role_ts(r) for r in roles)
    return (
        "    {\n"
        f"      club: {ts_str(club)},\n"
        f"      location: {ts_str(location)},\n"
        f"      period: {ts_str(period)},\n"
        "      roles: [\n"
        f"{roles_code}"
        "      ],\n"
        "    },\n"
    )


def sync_experiences(site_content: str, experiences: List[Dict[str, object]]) -> Tuple[str, int]:
    """
    Dynamically sync experience[] from resume/main.tex:
    - Updates title (designation), period, and bullets for matching roles.
    - Prepends newly added roles under existing clubs (preserving old roles & badges).
    - Prepends newly added clubs (preserving all existing/older clubs).
    - Never deletes existing clubs or roles from the portfolio.
    """
    changes = 0
    m = re.search(r"(\bexperience:\s*\[)", site_content)
    if not m:
        return site_content, 0
    open_idx = site_content.index("[", m.start())
    close_idx = find_matching_bracket(site_content, open_idx, "[", "]")
    if close_idx == -1:
        return site_content, 0

    exp_array = site_content[open_idx : close_idx + 1]

    # Locate top-level club objects inside experience[]
    club_spans: List[Tuple[int, int]] = []
    idx = 1
    while idx < len(exp_array) - 1:
        nxt = exp_array.find("{", idx)
        if nxt == -1:
            break
        end = find_matching_bracket(exp_array, nxt, "{", "}")
        if end == -1:
            break
        club_spans.append((nxt, end))
        idx = end + 1

    # Group parsed resume roles by normalized club name while preserving order
    grouped: Dict[str, List[Dict[str, object]]] = {}
    club_order: List[str] = []
    for exp in experiences:
        key = normalize_key(str(exp["club"]))
        if key not in grouped:
            grouped[key] = []
            club_order.append(key)
        grouped[key].append(exp)

    matched_clubs = set()
    new_exp_array = exp_array
    for start, end in reversed(club_spans):
        club_obj = new_exp_array[start : end + 1]
        club_m = re.search(r'club:\s*"([^"]*)"', club_obj)
        if not club_m:
            continue
        club_key = normalize_key(club_m.group(1))
        if club_key not in grouped:
            continue
        matched_clubs.add(club_key)
        resume_roles = grouped[club_key]

        roles_m = re.search(r"roles:\s*\[", club_obj)
        if not roles_m:
            continue
        r_open = club_obj.index("[", roles_m.start())
        r_close = find_matching_bracket(club_obj, r_open, "[", "]")
        if r_close == -1:
            continue

        roles_array = club_obj[r_open : r_close + 1]
        role_spans: List[Tuple[int, int]] = []
        ridx = 1
        while ridx < len(roles_array) - 1:
            rnxt = roles_array.find("{", ridx)
            if rnxt == -1:
                break
            rend = find_matching_bracket(roles_array, rnxt, "{", "}")
            if rend == -1:
                break
            role_spans.append((rnxt, rend))
            ridx = rend + 1

        matched_resume_indices = set()
        new_roles_array = roles_array
        for role_idx in range(len(role_spans) - 1, -1, -1):
            r_start, r_end = role_spans[role_idx]
            role_obj = new_roles_array[r_start : r_end + 1]
            title_m = re.search(r'title:\s*"([^"]*)"', role_obj)
            period_m = re.search(r'period:\s*"([^"]*)"', role_obj)
            matched_idx = None

            if title_m:
                existing_title_key = normalize_key(title_m.group(1))
                existing_words = set(existing_title_key.split())
                best_score = 0
                for ri, rr in enumerate(resume_roles):
                    if ri in matched_resume_indices:
                        continue
                    rr_words = set(normalize_key(str(rr["title"])).split())
                    score = len(existing_words & rr_words)
                    if score > best_score:
                        best_score = score
                        matched_idx = ri
                if best_score < 2:
                    matched_idx = None

            # Fallback: match by identical normalized period (handles complete title rebrands)
            if matched_idx is None and period_m:
                ep_key = normalize_key(period_m.group(1))
                for ri, rr in enumerate(resume_roles):
                    if ri in matched_resume_indices:
                        continue
                    if normalize_key(str(rr.get("period") or "")) == ep_key:
                        matched_idx = ri
                        break

            # Fallback: positional match only when role counts match and index unused
            if matched_idx is None and len(role_spans) == len(resume_roles) and role_idx not in matched_resume_indices:
                matched_idx = role_idx

            if matched_idx is None:
                continue

            matched_resume_indices.add(matched_idx)
            matched_role = resume_roles[matched_idx]
            updated_role = role_obj

            # Update bullets if changed
            new_bullets = matched_role.get("bullets") or []
            if new_bullets:
                b_m = re.search(r"bullets:\s*\[", updated_role)
                if b_m:
                    b_open = updated_role.index("[", b_m.start())
                    b_close = find_matching_bracket(updated_role, b_open, "[", "]")
                    if b_close != -1:
                        replacement_bullets = "[" + format_bullets_ts(list(new_bullets)) + "]"
                        current_bullets = updated_role[b_open : b_close + 1]
                        if current_bullets != replacement_bullets:
                            print(f"Syncing bullets for {club_m.group(1)} — {matched_role['title']}")
                            updated_role = (
                                updated_role[:b_open]
                                + replacement_bullets
                                + updated_role[b_close + 1 :]
                            )
                            changes += 1

            # Update period if changed
            new_period = str(matched_role.get("period") or "").strip()
            if new_period:
                p_m = re.search(r'(period:\s*")([^"]*)(")', updated_role)
                if p_m and p_m.group(2) != new_period:
                    print(f"Updating period for {matched_role['title']}: {p_m.group(2)} -> {new_period}")
                    updated_role = (
                        updated_role[: p_m.start(2)]
                        + new_period
                        + updated_role[p_m.end(2) :]
                    )
                    changes += 1

            # Update designation/title only if meaningfully changed (ignoring parenthetical/dash punctuation)
            new_title = str(matched_role.get("title") or "").strip()
            if new_title and title_m:
                old_title = title_m.group(1)
                if normalize_key(old_title) != normalize_key(new_title):
                    print(f"Updating designation for {club_m.group(1)}: {old_title} -> {new_title}")
                    updated_role = (
                        updated_role[: title_m.start(1)]
                        + json.dumps(new_title, ensure_ascii=False)[1:-1]
                        + updated_role[title_m.end(1) :]
                    )
                    changes += 1

            if updated_role != role_obj:
                new_roles_array = (
                    new_roles_array[:r_start]
                    + updated_role
                    + new_roles_array[r_end + 1 :]
                )

        # Prepend any brand-new roles added under this existing club
        new_role_entries = [
            format_role_ts(rr)
            for ri, rr in enumerate(resume_roles)
            if ri not in matched_resume_indices
        ]
        if new_role_entries:
            for ri, rr in enumerate(resume_roles):
                if ri not in matched_resume_indices:
                    print(f"Adding new role under {club_m.group(1)}: {rr['title']}")
                    changes += 1
            new_roles_array = (
                "[\n" + "".join(new_role_entries) + new_roles_array[1:].lstrip("\n")
            )

        if new_roles_array != roles_array:
            updated_club = (
                club_obj[:r_open] + new_roles_array + club_obj[r_close + 1 :]
            )
            new_exp_array = (
                new_exp_array[:start] + updated_club + new_exp_array[end + 1 :]
            )

    # Prepend any brand-new clubs from resume (preserving all older clubs)
    new_club_entries = []
    for club_key in club_order:
        if club_key in matched_clubs:
            continue
        roles = grouped[club_key]
        club_name = str(roles[0]["club"])
        location = str(roles[0].get("location") or "")
        period = str(roles[0].get("period") or "")
        print(f"Adding new company/club from resume: {club_name}")
        new_club_entries.append(format_club_ts(club_name, location, period, roles))
        changes += 1

    if new_club_entries:
        new_exp_array = "[\n" + "".join(new_club_entries) + new_exp_array[1:].lstrip("\n")

    if new_exp_array != exp_array:
        site_content = site_content[:open_idx] + new_exp_array + site_content[close_idx + 1 :]
    return site_content, changes


def sync_projects(site_content: str, projects: List[Dict[str, object]]) -> Tuple[str, int]:
    """Sync bullets for matching projects and prepend any newly added resume projects."""
    changes = 0
    m = re.search(r"(\bprojects:\s*\[)", site_content)
    if not m:
        return site_content, 0
    open_idx = site_content.index("[", m.start())
    close_idx = find_matching_bracket(site_content, open_idx, "[", "]")
    if close_idx == -1:
        return site_content, 0

    proj_array = site_content[open_idx : close_idx + 1]
    spans: List[Tuple[int, int]] = []
    idx = 1
    while idx < len(proj_array) - 1:
        nxt = proj_array.find("{", idx)
        if nxt == -1:
            break
        end = find_matching_bracket(proj_array, nxt, "{", "}")
        if end == -1:
            break
        spans.append((nxt, end))
        idx = end + 1

    matched_repos = set()
    new_proj_array = proj_array
    for start, end in reversed(spans):
        p_obj = new_proj_array[start : end + 1]
        repo_m = re.search(r'repo:\s*"([^"]*)"', p_obj)
        title_m = re.search(r'title:\s*"([^"]*)"', p_obj)
        existing_repo = normalize_url(repo_m.group(1)) if repo_m else ""
        existing_title = normalize_key(title_m.group(1)) if title_m else ""

        match = None
        for rp in projects:
            if existing_repo and normalize_url(str(rp["repo"])) == existing_repo:
                match = rp
                break
            if existing_title and normalize_key(str(rp["title"])) == existing_title:
                match = rp
                break

        if not match:
            continue
        matched_repos.add(normalize_url(str(match["repo"])))
        bullets = match.get("bullets") or []
        if not bullets:
            continue

        b_m = re.search(r"bullets:\s*\[", p_obj)
        if b_m:
            b_open = p_obj.index("[", b_m.start())
            b_close = find_matching_bracket(p_obj, b_open, "[", "]")
            if b_close != -1:
                replacement = (
                    "["
                    + format_bullets_ts(list(bullets), indent="        ", close_indent="      ")
                    + "]"
                )
                current = p_obj[b_open : b_close + 1]
                if current != replacement:
                    print(f"Syncing bullets for project: {match['title']}")
                    updated_p = p_obj[:b_open] + replacement + p_obj[b_close + 1 :]
                    new_proj_array = (
                        new_proj_array[:start] + updated_p + new_proj_array[end + 1 :]
                    )
                    changes += 1

    # Add brand new projects from resume that aren't in site.ts yet
    new_entries = []
    for rp in projects:
        repo_norm = normalize_url(str(rp["repo"]))
        if repo_norm in matched_repos:
            continue
        print(f"Adding new project from resume: {rp['title']}")
        bullets = list(rp.get("bullets") or [])
        stack = infer_project_stack(str(rp["title"]), bullets)
        stack_code = "[" + ", ".join(ts_str(s) for s in stack) + "]"
        bullets_code = (
            "["
            + format_bullets_ts(bullets, indent="        ", close_indent="      ")
            + "]"
            if bullets
            else "[]"
        )
        new_entries.append(
            "    {\n"
            f"      title: {ts_str(str(rp['title']))},\n"
            f"      stack: {stack_code},\n"
            f"      bullets: {bullets_code},\n"
            f"      repo: {ts_str(str(rp['repo']))},\n"
            "    },\n"
        )
        changes += 1

    if new_entries:
        new_proj_array = "[\n" + "".join(new_entries) + new_proj_array[1:].lstrip("\n")

    if new_proj_array != proj_array:
        site_content = site_content[:open_idx] + new_proj_array + site_content[close_idx + 1 :]
    return site_content, changes


def sync_dynamic_skills(site_content: str, skills_map: Dict[str, List[str]]) -> Tuple[str, int]:
    """Dynamically add any new skills and skill groups from LaTeX into site.ts."""
    changes = 0
    CATEGORY_MAPPING = {
        "Programming": "Languages",
        "Languages": "Languages",
        "Generative AI": "GenAI & NLP",
        "GenAI & NLP": "GenAI & NLP",
        "ML": "ML / Deep Learning",
        "ML / Deep Learning": "ML / Deep Learning",
        "Inference & Deployment": "Inference & Deployment",
        "Inference and Deployment": "Inference & Deployment",
        "Backend & Data": "Backend & Web",
        "Backend & Web": "Backend & Web",
        "Product & Delivery": "Product & Delivery",
        "Cloud & DevOps": "Cloud & DevOps",
        "Databases": "Databases",
    }

    for cat_name, items in skills_map.items():
        target_group = CATEGORY_MAPPING.get(cat_name, cat_name)
        pattern = re.compile(
            r'(\{\s*group:\s*"'
            + re.escape(target_group)
            + r'",\s*items:\s*\[)([\s\S]*?)(\]\s*,?\s*\})',
            re.MULTILINE,
        )
        m = pattern.search(site_content)

        if m:
            prefix, current_block, suffix = m.group(1), m.group(2), m.group(3)
            existing_items = {
                s.strip().lower()
                for s in re.findall(r'"([^"]*)"', current_block)
                if s.strip()
            }
            to_add = [item for item in items if item.lower() not in existing_items]
            if to_add:
                print(f"Dynamically adding to skill group '{target_group}': {to_add}")
                new_items_code = "".join(f"        {ts_str(item)},\n" for item in to_add)
                clean_current = current_block.rstrip()
                updated_block = (
                    (clean_current + "\n" if clean_current else "\n")
                    + new_items_code
                    + "      "
                )
                site_content = (
                    site_content[: m.start()]
                    + prefix
                    + updated_block
                    + suffix
                    + site_content[m.end() :]
                )
                changes += 1
        else:
            print(f"Creating new skill group in site.ts: '{target_group}' with items: {items}")
            items_code = "".join(f"        {ts_str(item)},\n" for item in items)
            new_group_code = (
                "    {\n"
                f"      group: {ts_str(target_group)},\n"
                "      items: [\n"
                f"{items_code}"
                "      ],\n"
                "    },\n"
            )
            sm = re.search(r"(skills:\s*\[\s*)", site_content)
            if sm:
                site_content = (
                    site_content[: sm.end()] + new_group_code + site_content[sm.end() :]
                )
                changes += 1

    return site_content, changes


def update_site_data(tex_path: Path, site_path: Path) -> bool:
    """Sync parsed resume data into src/data/site.ts."""
    if not tex_path.exists():
        print(f"Error: {tex_path} not found.")
        return False
    if not site_path.exists():
        print(f"Error: {site_path} not found.")
        return False

    tex_content = tex_path.read_text(encoding="utf-8")
    site_content = site_path.read_text(encoding="utf-8")

    sections = parse_latex_sections(tex_content)
    print("Parsed LaTeX sections:", list(sections.keys()))

    total_changes = 0

    identity = parse_identity(tex_content)
    if identity:
        site_content, c = sync_identity(site_content, identity)
        total_changes += c

    if "Education" in sections:
        site_content, c = sync_education(site_content, parse_education(sections["Education"]))
        total_changes += c

    if "Publications" in sections:
        site_content, c = sync_publications(
            site_content, parse_publications(sections["Publications"])
        )
        total_changes += c

    if "Professional Experience" in sections:
        site_content, c = sync_experiences(
            site_content, parse_experiences(sections["Professional Experience"])
        )
        total_changes += c

    if "Projects" in sections:
        site_content, c = sync_projects(site_content, parse_projects(sections["Projects"]))
        total_changes += c

    if "Technical Skills" in sections:
        site_content, c = sync_dynamic_skills(
            site_content, parse_skills(sections["Technical Skills"])
        )
        total_changes += c

    if total_changes > 0:
        site_path.write_text(site_content, encoding="utf-8")
        print(f"Successfully synchronized src/data/site.ts ({total_changes} update(s) applied).")
    else:
        print("src/data/site.ts is already aligned with resume/main.tex.")
    return True


if __name__ == "__main__":
    if not update_site_data(RESUME_TEX, SITE_TS):
        sys.exit(1)
