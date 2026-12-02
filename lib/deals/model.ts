/**
 * Deals — shapes, board columns and ordering. Safe for the browser (no database here).
 * Columns = the brief's stages (appConfig.stages) + Won + Lost.
 */
import { appConfig } from "@/app.config";

import { t } from "./t";

export type Deal = {
  id: string;
  title: string;
  contactId: string | null;
  contactName: string | null;
  amount: number;
  stage: string;
  /** Order inside its column, smallest first. */
  position: number;
  responsible: string | null;
  lostReason: string | null;
  isExample: boolean;
  createdAt: string;
};

export type DealInput = { title: string; contactId: string | null; amount: number; stage: string; responsible: string | null; lostReason?: string | null };

export const WON = "won";
export const LOST = "lost";

export type Column = { id: string; name: string; tone: "neutral" | "ok" | "danger" };

export function boardColumns(): Column[] {
  return [
    ...appConfig.stages.map((s) => ({ id: s.id, name: s.name, tone: "neutral" as const })),
    { id: WON, name: t("Won"), tone: "ok" },
    { id: LOST, name: t("Lost"), tone: "danger" },
  ];
}

export function isKnownStage(stage: string): boolean {
  return stage === WON || stage === LOST || appConfig.stages.some((s) => s.id === stage);
}

/** A stage the brief no longer has shows in the first column instead of disappearing. */
export function columnOf(stage: string): string {
  return isKnownStage(stage) ? stage : (appConfig.stages[0]?.id ?? stage);
}

export function stageName(stage: string): string {
  return boardColumns().find((c) => c.id === stage)?.name ?? stage;
}

/** Common reasons a deal is lost — offered as a list, with "Other" for the person's own words. */
export const LOST_REASONS = ["Too expensive", "Chose someone else", "No answer", "Not the right time", "Changed their mind"];

/**
 * "Take this one out and put it back beside that one": which side of the target the pointer was
 * released on decides before/after — an insert that is always "before" makes nudging a card one
 * place along a no-op.
 */
export function moveIdNextTo(ids: readonly string[], draggedId: string, targetId: string, after: boolean): string[] {
  const next = ids.filter((id) => id !== draggedId);
  const at = next.indexOf(targetId);
  if (!draggedId || draggedId === targetId || at < 0) return [...ids];
  next.splice(after ? at + 1 : at, 0, draggedId);
  return next;
}

/** A position between two neighbours (either may be missing) — only the moved card is written. */
export function positionBetween(prev: number | undefined, next: number | undefined): number {
  if (prev !== undefined && next !== undefined) return (prev + next) / 2;
  if (prev !== undefined) return prev + 1;
  if (next !== undefined) return next - 1;
  return 0;
}

export function byPosition(a: Deal, b: Deal): number {
  return a.position - b.position || Number(b.id) - Number(a.id);
}

/**
 * An amount as people type it: "1 500", "1'500", "1,500" and "1,500,000" (a comma before exactly three
 * digits groups thousands), "12,5" (a decimal comma), "1.500,50" / "1,500.50" (both: the later mark is
 * the decimal one). Anything unreadable is 0.
 */
export function parseAmount(text: string): number {
  let s = text.replace(/[^\d.,]/g, "");
  const comma = s.lastIndexOf(",");
  const dot = s.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) s = comma > dot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (comma >= 0) s = s.replace(/,(?=\d{3}(?!\d))/g, "").replace(",", ".");
  else if (s.indexOf(".") !== dot) s = s.replace(/\./g, ""); // "1.500.000"
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}
