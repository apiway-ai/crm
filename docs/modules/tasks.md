# Tasks

Tasks and reminders. On Apiway they are kept in the owner's Apiway calendar (SDK scope `tasks`). A copy that runs
without Apiway's key (a bare `npm run dev`, an open-source copy hosted elsewhere) keeps them in its own `tasks` table
(`db/migrations/135_tasks_local.sql`); `lib/tasks/store.ts` picks the side.

## Routes
- `/tasks` — open tasks in four groups: Overdue, Today, Upcoming, No date ("today" is the reader's today).
  A round check marks a task done (it leaves the list at once; the client's history gets "Done: …").
  A card opens its pop-up: what to do, when, the client, notes, delete. "Add" is the page's action.
- On Apiway before the owner allowed tasks, the page shows one line instead of the list. Without Apiway's key the
  same page works on the local table.

## Slot
`contact-card` → `ContactTasks`: the client's open tasks and "Add" with the client filled in. Creating a
task sends `contactUrl` (`publishedUrl()/contacts/<id>`) so the task in the Apiway calendar links back.

## Notes
- Apiway keeps a task's client from the moment it was made: moving a task to another client creates it
  again for that client and removes the old one (`updateTask` in `lib/tasks/actions.ts`).
- Tasks are ordered by their date, so there is no drag-to-reorder here.
