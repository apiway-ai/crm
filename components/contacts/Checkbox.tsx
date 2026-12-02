"use client";

/** The list's 14px checkbox: hairline square, filled black with a tick once checked. A real input underneath. */
export function Checkbox({ checked, onChange, ariaLabel }: { checked: boolean; onChange: (on: boolean) => void; ariaLabel: string }) {
  return (
    <span className="relative inline-flex h-3.5 w-3.5 align-middle">
      <input
        type="checkbox"
        aria-label={ariaLabel}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer h-3.5 w-3.5 cursor-pointer appearance-none rounded-[4px] border border-app-rule bg-app-bg transition-colors checked:border-app-foreground checked:bg-app-foreground hover:border-app-ink-soft focus-visible:ring-2 focus-visible:ring-app-foreground/25"
      />
      <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="pointer-events-none absolute inset-0 hidden text-app-bg peer-checked:block">
        <path d="M3.5 7.2l2.3 2.3 4.7-4.9" />
      </svg>
    </span>
  );
}
