"use client";

import { useEffect, useState } from "react";

/**
 * The reader's time zone for dates drawn in the browser. The server knows only UTC, so the first
 * render (on the server and in the browser) uses "UTC" — both agree, nothing flickers into an error —
 * and right after, the page switches to the reader's own zone (`undefined` = the browser's).
 */
export function useReaderZone(): string | undefined {
  const [zone, setZone] = useState<string | undefined>("UTC");
  useEffect(() => setZone(undefined), []);
  return zone;
}
