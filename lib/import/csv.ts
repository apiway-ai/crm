/**
 * A small CSV reader for exports from Excel, Google Sheets and other CRMs: a byte-order mark,
 * comma / semicolon / tab separators (whichever the first line uses most), quoted cells with
 * separators, quotes ("") and line breaks inside. Safe for the browser.
 */
function delimiterOf(text: string): string {
  const counts: Record<string, number> = { ",": 0, ";": 0, "\t": 0 };
  let quoted = false;
  for (const c of text) {
    if (c === '"') quoted = !quoted;
    else if (!quoted && (c === "\n" || c === "\r")) break;
    else if (!quoted && c in counts) counts[c]++;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 ? best[0] : ",";
}

export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const sep = delimiterOf(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
}

/**
 * A file's bytes as text. UTF-8 first (with or without a byte-order mark); UTF-16 when the file starts
 * with its mark (Excel's "Unicode text"); otherwise the Windows code page Excel still writes by default
 * — Cyrillic (1251) when the text has words of Cyrillic letters, Western (1252) otherwise.
 */
export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // In 1251 every byte from 0xC0 up is a Cyrillic letter, so Russian text has runs of them; Western
    // text has one accented letter here and there between plain ones.
    let run = 0;
    let words = 0;
    for (const b of bytes) {
      run = b >= 0xc0 ? run + 1 : 0;
      if (run === 3) words++;
    }
    return new TextDecoder(words > 0 ? "windows-1251" : "windows-1252").decode(bytes);
  }
}
