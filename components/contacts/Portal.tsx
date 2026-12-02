"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Renders into <body>. A pop-up opened from the page's header button must escape the header's own
 * layer (it sits under the rail otherwise). Mount it only after a click — never on the server.
 */
export function Portal({ children }: { children: ReactNode }) {
  return typeof document === "undefined" ? null : createPortal(children, document.body);
}
