# Import from CSV

An "Import" button next to "Add" on the client list (slot `contacts-actions`).

1. Drop a CSV file on the pop-up or click to choose one. Comma, semicolon and tab separators, quoted
   cells, a byte-order mark — all read (`lib/import/csv.ts`). UTF-8, UTF-16 and the Windows code pages
   Excel writes by default (1251 for Cyrillic, 1252 otherwise) are told apart by `decodeText`. Excel
   files: save as CSV first.
2. Each column is matched to the name or a field by its header (`lib/import/mapping.ts`: "E-mail",
   "Телефон", "First name"…); the person can change any of them. Several columns on the name are joined
   ("First name" + "Last name"). The first five rows are shown as they will be imported.
3. Import sends the rows in batches of up to 500 rows and ~200k characters (a server action takes 1 MB at
   most); each batch goes in as one statement. If one fails, the button offers the rows that are left and
   goes on from there — nothing is sent twice. A row without a name is skipped; a row whose email or phone
   (digits only) already belongs to a client — or to an earlier row — is a duplicate and skipped. Each
   new client gets an "Imported from <file>" line in its history. A toast says how many went in.

No table of its own.
