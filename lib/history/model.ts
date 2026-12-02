/** One line of a client's history — an activity, a note or an email. Safe for the browser. */
export type HistoryKind = "created" | "stage" | "won" | "lost" | "note" | "form" | "task" | "mail";

export type HistoryItem = {
  key: string;
  kind: HistoryKind;
  at: string;
  text: string;
  author: string | null;
  /** Notes can be edited and deleted. */
  noteId?: string;
  /** Emails open in Apiway Mail. */
  url?: string;
  isExample?: boolean;
};

export const KIND_LABEL: Record<HistoryKind, string> = {
  created: "Added",
  stage: "Stage changed",
  won: "Won",
  lost: "Lost",
  note: "Note",
  form: "Request from a form",
  task: "Task",
  mail: "Email",
};
