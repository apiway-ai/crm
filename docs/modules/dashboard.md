# Dashboard

How the business is doing over a period — `/dashboard?p=today|7d|30d|month|all` (default 30 days).
The period picker is the page's action (top right); each preset is a link.

- Tiles: new clients, deals created, won, revenue (sum of won amounts), average check (revenue / won),
  conversion (won / (won + lost)) — won and lost counted by the date they were won or lost.
- Funnel: deals created in the period, by the stage they are at now, with counts and sums.
- New clients over time: hours for today, days up to two months, months beyond (all time).
- Where clients came from: only when the brief has a select field with id `source`.

All SQL is in `lib/dashboard/stats.ts` and runs in the server component; bars are plain boxes, no chart
library. Days are UTC days — the server does not know the reader's time zone.
