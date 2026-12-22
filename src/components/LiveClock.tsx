import { useEffect, useState } from "react";

/* Live local IST clock (subtle editorial touch inspired by top global portfolios).
   Updates once every 30s — virtually zero CPU cost. */

function formatIst(): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
  } catch {
    return "--:--";
  }
}

export default function LiveClock() {
  const [time, setTime] = useState<string>(() => formatIst());

  useEffect(() => {
    const id = window.setInterval(() => setTime(formatIst()), 30000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span className="liveclock" title="Local time in Ahmedabad, India (IST)">
      <span className="liveclock__dot" aria-hidden="true" />
      <span>AMD · {time} IST</span>
    </span>
  );
}
