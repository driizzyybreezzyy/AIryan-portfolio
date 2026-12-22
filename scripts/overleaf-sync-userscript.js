// ==UserScript==
// @name         Overleaf to Portfolio 1-Click Sync
// @namespace    https://aryan-portfolio-888.vercel.app/
// @version      1.2
// @description  Adds a 1-click button inside Overleaf to push your resume directly to your portfolio GitHub repo
// @author       Aryan Bhavsar
// @match        https://www.overleaf.com/project/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @connect      api.github.com
// ==/UserScript==

(function () {
  'use strict';

  const DEFAULT_PROJECT_ID = '66918769d8a1557bddb39282';
  const GITHUB_REPO = 'driizzyybreezzyy/AIryan-portfolio';
  const FILE_PATH = 'resume/main.tex';
  const BRANCH = 'main';

  function getCurrentProjectId() {
    const m = location.pathname.match(/\/project\/([a-f0-9]+)/i);
    return m ? m[1] : null;
  }

  function getPreferredProjectId() {
    const stored = GM_getValue('preferred_project_id');
    return stored === undefined ? DEFAULT_PROJECT_ID : stored;
  }

  function getGitHubToken(forcePrompt = false) {
    let token = forcePrompt ? null : GM_getValue('gh_token');
    if (!token) {
      token = prompt(
        'Enter your GitHub Personal Access Token (classic, with repo scope):\nThis is stored locally in Tampermonkey to push changes to ' +
          GITHUB_REPO +
          '.'
      );
      if (token) GM_setValue('gh_token', token.trim());
    }
    return token ? token.trim() : null;
  }

  function getLatexContent() {
    // 1. Try modern CodeMirror 6 editor (Overleaf current)
    const cm = document.querySelector('.cm-content');
    if (cm && cm.cmView && cm.cmView.view && cm.cmView.view.state) {
      return cm.cmView.view.state.doc.toString();
    }
    // 2. Try ACE editor (legacy Overleaf)
    if (window.ace && typeof window.ace.edit === 'function') {
      try {
        const editor = window.ace.edit('editor');
        if (editor) return editor.getValue();
      } catch (e) {}
    }
    // 3. Abort instead of reading partial visible .cm-line nodes (avoids truncating main.tex)
    if (cm) {
      const lines = cm.querySelectorAll('.cm-line');
      if (lines.length > 0) {
        console.warn('[Portfolio Sync] CodeMirror state (cmView) unavailable; aborting rather than pushing only visible lines.');
      }
    }
    return null;
  }

  function triggerSync() {
    const currentId = getCurrentProjectId();
    const preferredId = getPreferredProjectId();

    if (currentId && preferredId && currentId !== preferredId) {
      const proceed = confirm(
        'This Overleaf project (' +
          currentId +
          ') is different from your default Resume_Pipeline project (' +
          preferredId +
          ').\n\nPush this project to your portfolio anyway?\n(Tip: you can update the default anytime from the Tampermonkey menu.)'
      );
      if (!proceed) return;
    }

    const content = getLatexContent();
    if (!content) {
      alert(
        'Could not read editor text. Switch to Code Editor (not Visual Editor) and make sure main.tex is open.'
      );
      return;
    }

    if (!content.includes('\\documentclass') || !content.includes('\\end{document}')) {
      const ok = confirm(
        'The open file does not look like a complete LaTeX resume (missing \\documentclass or \\end{document}). Push anyway?'
      );
      if (!ok) return;
    }

    pushToGitHub(content);
  }

  async function pushToGitHub(content) {
    const token = getGitHubToken();
    if (!token) {
      alert('GitHub Token required to sync.');
      return;
    }

    const btn = document.getElementById('sync-to-portfolio-btn');
    if (btn) btn.innerText = '⏳ Syncing...';

    // 1. Get current file SHA if it exists
    const getUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}?ref=${BRANCH}`;
    GM_xmlhttpRequest({
      method: 'GET',
      url: getUrl,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.v3+json',
      },
      onload: function (res) {
        if (res.status === 401 || res.status === 403) {
          if (btn) btn.innerText = '❌ Auth Error';
          const reset = confirm(
            'GitHub rejected your token (HTTP ' +
              res.status +
              '). Clear saved token and re-enter it?'
          );
          if (reset) GM_setValue('gh_token', '');
          return;
        }

        if (res.status !== 200 && res.status !== 404) {
          if (btn) btn.innerText = '❌ Fetch Error';
          alert(
            'GitHub returned HTTP ' +
              res.status +
              ' while checking ' +
              FILE_PATH +
              '. Aborting sync to avoid overwriting blindly.\n\n' +
              res.responseText
          );
          return;
        }

        let sha = null;
        if (res.status === 200) {
          const data = JSON.parse(res.responseText);
          sha = data.sha;
        }

        // 2. PUT updated content (base64 encoded)
        const putUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}`;
        const payload = {
          message: 'docs(resume): update resume from Overleaf [trigger-sync]',
          content: btoa(unescape(encodeURIComponent(content))),
          branch: BRANCH,
        };
        if (sha) payload.sha = sha;

        GM_xmlhttpRequest({
          method: 'PUT',
          url: putUrl,
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github.v3+json',
            'Content-Type': 'application/json',
          },
          data: JSON.stringify(payload),
          onload: function (putRes) {
            if (putRes.status === 200 || putRes.status === 201) {
              if (btn) btn.innerText = '✅ Synced to Portfolio!';
              setTimeout(() => {
                if (btn) btn.innerText = '⚡ Sync to Portfolio';
              }, 4000);
              alert(
                '🚀 Success! Updated resume pushed to GitHub.\nGitHub Actions will compile public/resume.pdf, sync src/data/site.ts, verify the build, and deploy to Vercel.'
              );
            } else {
              if (btn) btn.innerText = '❌ Sync Failed';
              alert('Error pushing to GitHub (HTTP ' + putRes.status + '): ' + putRes.responseText);
            }
          },
          onerror: function (err) {
            if (btn) btn.innerText = '❌ Error';
            alert('Network error connecting to GitHub: ' + JSON.stringify(err));
          },
        });
      },
      onerror: function (err) {
        if (btn) btn.innerText = '❌ Error';
        alert('Network error checking GitHub file: ' + JSON.stringify(err));
      },
    });
  }

  function addSyncButton() {
    if (document.getElementById('sync-to-portfolio-btn')) return;
    if (!document.body) return;

    const btn = document.createElement('button');
    btn.id = 'sync-to-portfolio-btn';
    btn.innerText = '⚡ Sync to Portfolio';
    btn.title = 'Push Resume_Pipeline main.tex to ' + GITHUB_REPO;
    btn.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 999999;
      background: #1FB257;
      color: #0A0F0C;
      font-weight: bold;
      border: 1px solid #E9C46A;
      border-radius: 8px;
      padding: 10px 16px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.4);
      cursor: pointer;
      font-family: sans-serif;
      font-size: 13px;
      transition: all 0.2s ease;
    `;

    btn.onmouseover = () => (btn.style.transform = 'scale(1.05)');
    btn.onmouseout = () => (btn.style.transform = 'scale(1)');
    btn.onclick = triggerSync;

    document.body.appendChild(btn);
    console.log('[Portfolio Sync] Button injected for project', getCurrentProjectId() || 'unknown');
  }

  // Register Tampermonkey menu commands as always-available fallbacks
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('⚡ Sync Resume to Portfolio', triggerSync);
    GM_registerMenuCommand('📌 Set Current Project as Default', () => {
      const id = getCurrentProjectId();
      if (!id) {
        alert('Open an Overleaf project first before setting it as default.');
        return;
      }
      GM_setValue('preferred_project_id', id);
      alert('Default Resume_Pipeline project updated to: ' + id);
    });
    GM_registerMenuCommand('🔑 Reset GitHub Token', () => {
      GM_setValue('gh_token', '');
      alert('Saved GitHub token cleared. You will be prompted on next sync.');
    });
  }

  // Always inject button on Overleaf project pages (don't block on editor selector)
  addSyncButton();
  setInterval(addSyncButton, 2000);
})();
