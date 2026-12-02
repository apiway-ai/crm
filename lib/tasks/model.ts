/**
 * Task shapes and grouping, safe for the browser. Where tasks are kept (the Apiway calendar, or the app's
 * own table without Apiway) is decided in lib/tasks/store.ts.
 */
import type { ApiwayTask } from "@/apiway-kit/sdk";

export type Task = ApiwayTask;

export type TaskInput = { title: string; notes: string; dueAt: string | null; contactId: string | null };

export type GroupId = "overdue" | "today" | "upcoming" | "none";

export const GROUPS: { id: GroupId; label: string }[] = [
  { id: "overdue", label: "Overdue" },
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "none", label: "No date" },
];

/** "2026-09-26" for a moment in a zone (`undefined` = the browser's own). */
export function dayKey(value: string | Date, zone: string | undefined): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function groupOf(task: Task, now: Date, zone: string | undefined): GroupId {
  if (!task.dueAt || Number.isNaN(new Date(task.dueAt).getTime())) return "none";
  const due = dayKey(task.dueAt, zone);
  const today = dayKey(now, zone);
  return due < today ? "overdue" : due === today ? "today" : "upcoming";
}

export function byDue(a: Task, b: Task): number {
  return (a.dueAt ? new Date(a.dueAt).getTime() : Infinity) - (b.dueAt ? new Date(b.dueAt).getTime() : Infinity) || a.title.localeCompare(b.title);
}

/** An ISO moment → the value of <input type="datetime-local"> in the browser's zone. */
export function toLocalInput(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
