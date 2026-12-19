"use client";

import { useEffect, useState } from "react";

type LiveClockProps = {
  locale: string;
  timeZone: string;
};

/** Current local time in the given zone. Renders nothing until mounted. */
export function LiveClock({ locale, timeZone }: LiveClockProps) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const format = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone,
    });
    const tick = () => setTime(format.format(new Date()));
    tick();
    const interval = window.setInterval(tick, 10_000);
    return () => window.clearInterval(interval);
  }, [locale, timeZone]);

  if (!time) return null;
  return <time>{time}</time>;
}
