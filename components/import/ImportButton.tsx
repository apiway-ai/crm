"use client";

/**
 * "Import" next to the client list's Add (slot "contacts-actions"): drop or pick a CSV, check which
 * column goes where (guessed from the headers), see the first rows, import. Duplicates by email or
 * phone are skipped. Excel files: "Save as → CSV" first.
 */
import { Upload } from "lucide-react";
import { useRef, useState } from "react";

import { btn, btnGhost, btnHeaderWhite, Dialog, Select, td, th, useToast } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { importContacts } from "@/lib/import/actions";
import { decodeText, parseCsv } from "@/lib/import/csv";
import { applyMapping, guessTarget, NAME, SKIP, type ImportRow } from "@/lib/import/mapping";
import { t } from "@/lib/import/t";
import { Portal } from "@/components/contacts/Portal";

type Parsed = { fileName: string; headers: string[]; rows: string[][] };

/** A batch: at most 500 rows and ~200k characters — a server action takes a body of 1 MB at most. */
const BATCH_ROWS = 500;
const BATCH_CHARS = 200_000;

function batches(rows: ImportRow[], from: number): { end: number; rows: ImportRow[] }[] {
  const out: { end: number; rows: ImportRow[] }[] = [];
  let cur: ImportRow[] = [];
  let size = 0;
  for (let i = from; i < rows.length; i++) {
    const len = JSON.stringify(rows[i]).length;
    if (cur.length && (cur.length >= BATCH_ROWS || size + len > BATCH_CHARS)) {
      out.push({ end: i, rows: cur });
      cur = [];
      size = 0;
    }
    cur.push(rows[i]);
    size += len;
  }
  if (cur.length) out.push({ end: rows.length, rows: cur });
  return out;
}

export function ImportButton() {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<Parsed | null>(null);
  const [targets, setTargets] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  // Rows already imported from this file and the counts so far: "Try again" goes on from there.
  const [sent, setSent] = useState(0);
  const total = useRef({ added: 0, duplicates: 0, noName: 0 });
  const pickRef = useRef<HTMLInputElement | null>(null);
  const toast = useToast();

  const pick = (next: Parsed | null) => {
    setFile(next);
    setSent(0);
    total.current = { added: 0, duplicates: 0, noName: 0 };
  };

  const close = () => {
    if (busy) return;
    setOpen(false);
    pick(null);
  };

  const read = async (f: File | undefined) => {
    if (!f) return;
    if (/\.(xlsx?|numbers|ods)$/i.test(f.name)) {
      toast(t("Save the table as CSV first (File → Save as → CSV), then drop it here."), "error");
      return;
    }
    const rows = parseCsv(decodeText(new Uint8Array(await f.arrayBuffer())));
    if (rows.length < 2) {
      toast(t("No rows found in this file."), "error");
      return;
    }
    const headers = rows[0];
    const guessed = headers.map((h) => guessTarget(h, appConfig.fields));
    const free = guessed.indexOf(SKIP);
    if (!guessed.includes(NAME) && free >= 0) guessed[free] = NAME; // the first unmatched column holds the name
    pick({ fileName: f.name, headers, rows: rows.slice(1) });
    setTargets(guessed);
  };

  const run = async () => {
    if (!file) return;
    setBusy(true);
    const sum = total.current;
    try {
      for (const batch of batches(applyMapping(file.rows, targets), sent)) {
        const r = await importContacts(batch.rows, file.fileName);
        sum.added += r.added;
        sum.duplicates += r.duplicates;
        sum.noName += r.noName;
        setSent(batch.end);
      }
      toast(t("Imported: {added}. Duplicates skipped: {duplicates}. Without a name: {noName}.", sum));
      setBusy(false);
      setOpen(false);
      pick(null);
    } catch {
      setBusy(false);
      toast(t("Imported: {added}. The rest did not go through — try again.", sum), "error");
    }
  };

  const options = [
    { value: SKIP, label: t("Skip") },
    { value: NAME, label: t("Name") },
    ...appConfig.fields.map((f) => ({ value: f.id, label: f.label })),
  ];
  const preview = file ? applyMapping(file.rows.slice(0, 5), targets) : [];
  const shownFields = appConfig.fields.filter((f) => targets.includes(f.id));

  return (
    <>
      {/* On a phone the header row also holds the app's name and "Add": the icon alone is enough there. */}
      <button type="button" className={btnHeaderWhite + " max-sm:px-3"} aria-label={t("Import")} onClick={() => setOpen(true)}>
        <Upload size={16} aria-hidden="true" />
        <span className="max-sm:hidden">{t("Import")}</span>
      </button>
      {open ? (
        <Portal>
          <Dialog
            open
            title={t("Import {clients}", { clients: appConfig.clientNoun.many.toLowerCase() })}
            onClose={close}
            width="max-w-2xl"
            footer={
              file ? (
                <>
                  <button type="button" className={btnGhost} disabled={busy} onClick={() => pick(null)}>
                    {t("Another file")}
                  </button>
                  <button type="button" className={btn} disabled={busy || !targets.includes(NAME)} onClick={() => void run()}>
                    {busy ? t("Importing…") : t("Import {count}", { count: file.rows.length - sent })}
                  </button>
                </>
              ) : undefined
            }
          >
            {!file ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => pickRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") pickRef.current?.click();
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(false);
                  void read(e.dataTransfer.files[0]);
                }}
                className={
                  "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed px-6 py-12 text-center transition-colors " +
                  (over ? "border-app-foreground bg-app-hover" : "border-app-rule hover:bg-app-hover")
                }
              >
                <Upload size={20} aria-hidden="true" />
                <p className="text-[14px] text-app-foreground">{t("Drop a CSV file here or click to choose")}</p>
                <p className="text-pretty text-[12px] text-app-ink-muted">{t("From Excel or Google Sheets: File → Download / Save as → CSV. The first row must be the headers.")}</p>
                <input ref={pickRef} type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => void read(e.target.files?.[0])} />
              </div>
            ) : (
              <div className="space-y-5">
                <p className="text-[13px] text-app-ink-muted">{t("{file}: {count} rows. Check where each column goes.", { file: file.fileName, count: file.rows.length })}</p>
                <ul className="divide-y divide-app-edge rounded-[12px] border border-app-edge">
                  {file.headers.map((h, i) => (
                    <li key={i} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-app-foreground">{h || t("Column {n}", { n: i + 1 })}</p>
                        <p className="truncate text-[12px] text-app-ink-soft">{file.rows.find((r) => r[i])?.[i] ?? "—"}</p>
                      </div>
                      <Select className="sm:w-[220px]" ariaLabel={h} value={targets[i] ?? SKIP} onChange={(v) => setTargets(targets.map((x, j) => (j === i ? v : x)))} options={options} />
                    </li>
                  ))}
                </ul>
                {!targets.includes(NAME) ? <p className="text-[13px] text-app-danger-soft">{t("Choose the column with the name.")}</p> : null}
                <div className="overflow-x-auto rounded-[12px] border border-app-edge">
                  <table className="w-full min-w-[480px] table-fixed">
                    <thead>
                      <tr>
                        <th className={th + " !px-3"}>{t("Name")}</th>
                        {shownFields.map((f) => (
                          <th key={f.id} className={th + " !px-3 whitespace-nowrap"}>
                            {f.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((r, i) => (
                        <tr key={i} className="border-t border-app-rule">
                          <td className={td + " !px-3 truncate"}>{r.name || <span className="text-app-danger-soft">{t("no name")}</span>}</td>
                          {shownFields.map((f) => (
                            <td key={f.id} className={td + " !px-3 truncate text-app-ink-muted"}>
                              {r.data[f.id] ?? ""}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Dialog>
        </Portal>
      ) : null}
    </>
  );
}
