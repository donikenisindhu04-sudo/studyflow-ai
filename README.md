# StudyFlow AI

A full-stack AI study planner with Groq-powered planning, JWT authentication, role-based access, SQLite persistence, progress tracking, and visible agent traces. The UI uses Midnight Black `#0B0B0C`, Pure White `#FFFFFF`, and Lime Green `#C6F432`.

## Features
- Student registration/login with bcrypt password hashing and 7-day JWT sessions.
- Role-based authorization (`student`, `admin`). Set `ADMIN_EMAIL` to grant the admin role at registration.
- Groq-powered study plan generation (Planner Agent), calendar context tool, database persistence tool, progress validation, and reviewer trace.
- Private goals, schedules, task completion, task deletion, and execution history.
- Admin-only platform overview.
- Zod request validation, Helmet, CORS, and login/register rate limiting.

## Requirements
- Node.js 20+
- Groq API key from https://console.groq.com/keys

## Local setup
```bash
npm install
cp server/.env.example server/.env
# Edit server/.env and set JWT_SECRET, GROQ_API_KEY, ADMIN_EMAIL
npm run dev
```
Frontend: http://localhost:5173 · API: http://localhost:4000

## Production build
```bash
npm run build
npm start
```
Set `CLIENT_ORIGIN` to the deployed frontend origin. Set `VITE_API_URL` at frontend build time to the deployed API base ending in `/api`. Persist `server/data/studyflow.sqlite` on a durable volume. For multi-instance production, replace SQLite with managed PostgreSQL.

## Environment variables
| Variable | Purpose |
|---|---|
| `PORT` | API port (default 4000) |
| `JWT_SECRET` | Long random signing secret; required |
| `GROQ_API_KEY` | Groq key; backend only |
| `GROQ_MODEL` | Defaults to `llama-3.3-70b-versatile` |
| `CLIENT_ORIGIN` | Allowed frontend origin(s), comma-separated |
| `ADMIN_EMAIL` | Email granted admin role on signup |

## Agent architecture
```text
Student goal
  -> Orchestrator
      -> Calendar context tool (current date)
      -> Planner Agent (Groq JSON generation)
      -> Progress Agent (date/session constraints)
      -> Database tool (persist schedule)
      -> Reviewer Agent (schedule review)
  -> Visible execution trace + editable student schedule
```

All database reads/writes are scoped to the authenticated user. Admin endpoints require the `admin` role. AI secrets are never exposed to the browser. Generated schedules are suggestions and can be edited or deleted by the student.

## Deployment notes
Deploy the API as a Node web service and the client as a static Vite site, or use a platform that supports both. Configure environment variables and a persistent volume for SQLite. Never commit `.env` or API keys. Add a strong unique `JWT_SECRET` in production.
