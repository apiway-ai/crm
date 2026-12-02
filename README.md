# Open-source CRM for small businesses: clients, deals, tasks, request forms

A ready CRM you can run in one command and change in plain words with your AI agent — for a salon, a clinic,
a studio, a school or any small service business.

![CRM deals board with example data](docs/screenshot.png)


**Run it:**

```bash
npm install && npm run dev
```

Open http://localhost:3000. No account, no keys, no database to set up — it uses a built-in database in `.data/`.
With Docker and Postgres instead: `docker compose up`.

**Put it online:**

```bash
npx -y apiway deploy
```

Publish anywhere. Easiest: the command above — hosting, a database and an address in a minute, free to start.
No account yet: `npx -y apiway deploy --anonymous`.

## What is inside

- **Clients** — a table with search and filters, a card for each client with their history and notes.
- **Deals** (called Appointments or Orders when the business works that way) — a pipeline board with stages, drag and drop, sums per stage, won and lost with a reason.
- **Tasks** — to-dos with dates, grouped Overdue / Today / Upcoming, linked to a client.
- **Request forms** — a public form for your site; every request becomes a client and a deal.
- **Import** — clients from Excel or CSV.
- **Dashboard** — new clients, deals and money for any period.
- **AI messages** — a client's card writes a message to them (runs through Apiway).
- Works on a phone. Example data on the first start, removed with one button.

## Make it yours

Everything a business changes is in one file, `app.config.ts`: what clients and deals are called (patients,
students, orders…), the pipeline stages, the client fields. Tell your agent what your business is —
`AGENTS.md` tells it how to adapt the rest.

## On Apiway

Run on Apiway, it also gets: sign-in for your team, clients imported from your mail, tasks in your Apiway
calendar, new-request alerts in Telegram, AI messages. Without Apiway these parts stay quietly off (tasks are kept
in the app's own database) and the rest works the same.

Before a self-hosted copy is reachable from the internet, set `APP_PASSWORD` (and `APP_USER`, default `admin`):
without it anyone who knows the address can open it. Request forms (`/public/*`) stay open on purpose.

## Your agent and Apiway

The folder carries the Apiway MCP config for Claude Code, Cursor, VS Code / Copilot, Codex, Gemini CLI, Qwen Code,
Roo Code, Kilo Code, Kiro, Zed, Continue, OpenCode and Crush — open it and allow `apiway`. Any other agent: see
`AGENTS.md` → «Connect Apiway to your agent».

## Self-hosting

- Set `DATABASE_URL` to your Postgres (required in production); migrations run by themselves on start.
- The server listens on `PORT` (3000). `Dockerfile` and `docker-compose.yml` included.
- AI, email and SMS features run through Apiway; without it they stay quietly off and the rest works the same.

License: MIT.
