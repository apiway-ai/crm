"use client";

import { useState } from "react";

import { btn, btnGhost, textarea, useToast } from "@/apiway-kit/design-system";
import { draftMessage } from "@/lib/ai/actions";

export function DraftForm({ contactId }: { contactId: string }) {
  const toast = useToast();
  const [goal, setGoal] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function write() {
    setBusy(true);
    const r = await draftMessage(contactId, goal).catch(() => ({ ok: false as const, message: "Could not write it — try again." }));
    setBusy(false);
    if (r.ok) setText(r.text);
    else toast(r.message);
  }

  return (
    <div className="mt-3 flex flex-col gap-3">
      <textarea className={textarea} rows={2} placeholder="What is it about? For example: remind about tomorrow's visit" value={goal} onChange={(e) => setGoal(e.target.value)} />
      <div className="flex gap-2">
        <button type="button" className={btn} disabled={busy || !goal.trim()} onClick={write}>
          {busy ? "Writing…" : "Write"}
        </button>
        {text ? (
          <button
            type="button"
            className={btnGhost}
            onClick={async () => {
              await navigator.clipboard.writeText(text);
              toast("Copied");
            }}
          >
            Copy
          </button>
        ) : null}
      </div>
      {text ? <textarea className={textarea} rows={5} value={text} onChange={(e) => setText(e.target.value)} /> : null}
    </div>
  );
}
