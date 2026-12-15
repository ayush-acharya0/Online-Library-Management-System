# Pokhara University Library — Online Library Management System

A full-stack library circulation system built for the SRS in
`Online_Library_Management_System_SRS.txt`. Students can discover books and
request them; librarians manage inventory, approve requests, issue copies, and
record returns. Fines are calculated from overdue days when a book comes back.

The application uses a **React + Vite + Tailwind CSS** frontend and a
**Node.js + Express + Prisma + PostgreSQL** backend. Authentication uses an
httpOnly JWT cookie, passwords are hashed with bcrypt, and role checks are
enforced by the API as well as the UI.

## Features

### Student

- Register and sign in independently.
- Search the catalog by title, author, ISBN, or category; filter by
  availability.
- Request a physical copy of a book.
- Cancel a pending request.
- Track approved, issued, and rejected requests.
- See active borrowed books, due dates, and estimated overdue fines.
- Review complete borrowing history with final fine records.

### Librarian

- Dashboard with live inventory, request, and overdue figures.
- Add, edit, archive, or delete books and their physical copies.
- Approve or reject borrowing requests; approval reserves one copy.
- Issue a reserved copy to a student with a due date.
- Record returns and persist any overdue fine.
- Review active, returned, and overdue loans.
- Search student records and inspect each student's loans, requests, and fines.

### System rules

- There are exactly two roles: `STUDENT` and `LIBRARIAN`. There is no
  administrator role.
- Public registration always creates a student. Librarian accounts are created
  only through a protected CLI command (or the optional development seed).
- Each title has individually tracked physical copies with `AVAILABLE`,
  `RESERVED`, or `ON_LOAN` status.
- A copy cannot have two active loans; this is enforced by a PostgreSQL partial
  unique index and transactional checks.
- A student cannot have more than one open request for the same book.
- Approval reserves a specific copy. Issuing converts that reservation into a
  loan. Returning the loan releases the copy.
- A student may have at most `MAX_ACTIVE_LOANS` active loans (default: 3).
- Fines are `overdue days × fine per day`. The rate is read from the central
  server configuration when a return is recorded and stored on the fine record.
- Books with borrowing history are archived instead of hard-deleted so records
  remain intact. Books with active loans or open requests cannot be removed.
- Online fine payment and advanced analytics are intentionally out of scope.

## Tech stack

| Layer      | Technology                                              |
| ---------- | ------------------------------------------------------- |
| Frontend   | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios |
| Icons      | Lucide React                                            |
| Backend    | Node.js, Express 5, Zod                                 |
| Database   | PostgreSQL 17, Prisma 6                                 |
| Auth       | httpOnly JWT cookie, bcrypt (cost 12)                   |
| Testing    | Vitest + Supertest against a real PostgreSQL test DB     |

## Project structure

```text
.
├── client/                     # React frontend
│   ├── src/
│   │   ├── api/                # Axios API modules
│   │   ├── components/         # Shared UI, book, borrowing, layout components
│   │   ├── context/            # Auth and toast providers
│   │   ├── hooks/              # Small reusable hooks
│   │   ├── layouts/            # Student, librarian, and auth shells
│   │   ├── pages/              # Student, librarian, auth, and 404 pages
│   │   ├── routes/             # Protected/public route guards
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vite.config.js          # Proxies /api to localhost:4000
├── server/
│   ├── prisma/                 # Schema, migrations, seed
│   ├── scripts/                # Secure librarian provisioning CLI
│   ├── src/
│   │   ├── config/             # Validated environment configuration
│   │   ├── middleware/         # Auth, validation, errors, origin check
│   │   ├── modules/            # Auth, books, requests, loans, students, dashboards
│   │   └── utils/
│   └── tests/                  # Integration tests
├── docker-compose.yml          # Optional PostgreSQL container
└── package.json                # npm workspaces and root scripts
```

## Prerequisites

- Node.js 22 or newer
- npm 10 or newer
- PostgreSQL 17 (local installation or Docker)

## Setup

### 1. Install dependencies

From the repository root:

```bash
npm install
```

Dependencies are installed for both workspaces.

### 2. Start PostgreSQL

#### Option A — Docker Compose

Create a root `.env` for the database container:

```bash
cp .env.example .env
```

Set a strong password in `.env`:

```dotenv
POSTGRES_USER=lms
POSTGRES_PASSWORD=your-database-password
POSTGRES_DB=library_dev
POSTGRES_PORT=5432
```

Then start the database:

```bash
docker compose up -d
```

The init script also creates the isolated `library_test` database used by the
backend tests.

#### Option B — Local PostgreSQL (Homebrew example)

```bash
brew services start postgresql@17

psql postgres <<'SQL'
CREATE ROLE lms LOGIN PASSWORD 'your-database-password';
CREATE DATABASE library_dev OWNER lms;
CREATE DATABASE library_test OWNER lms;
SQL
```

If the role/database already exist, skip those statements. Adjust the port if
your PostgreSQL instance is not on `5432`.

### 3. Configure the API

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```dotenv
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://lms:your-database-password@localhost:5432/library_dev?schema=public
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=replace-with-at-least-32-random-characters
SESSION_TTL_HOURS=8
COOKIE_NAME=lms_session
FINE_PER_DAY=5
LOAN_PERIOD_DAYS=14
MAX_ACTIVE_LOANS=3
APP_TIMEZONE=Asia/Kathmandu
```

Generate a suitable JWT secret with:

```bash
openssl rand -hex 32
```

The server refuses to start if required environment values are missing or
invalid.

### 4. Apply migrations

For a local development database:

```bash
npm run db:migrate
```

For a deployed environment, use migrations without the development workflow:

```bash
npm run db:migrate:deploy
```

### 5. Seed sample data (optional)

Add optional seed account values to `server/.env`:

```dotenv
SEED_LIBRARIAN_NAME=Library Admin
SEED_LIBRARIAN_EMAIL=librarian@example.com
SEED_LIBRARIAN_PASSWORD=choose-a-strong-password

SEED_STUDENT_NAME=Demo Student
SEED_STUDENT_EMAIL=student@example.com
SEED_STUDENT_PASSWORD=choose-a-strong-password
```

Then run:

```bash
npm run db:seed
```

The seed adds eight sample books and creates the configured demo accounts only
when they do not already exist. It is safe to rerun. No real credentials are
committed to the repository.

### 6. Run the application

From the root:

```bash
npm run dev
```

- Frontend: <http://localhost:5173>
- API: <http://localhost:4000>
- Health check: <http://localhost:4000/api/health>

Vite proxies `/api` to the API server, so cookies work on the same browser
origin during development.

Useful individual commands:

```bash
npm run dev:server
npm run dev:client
npm run build
npm run lint
npm test
```

## Creating a librarian account

Librarian accounts must not be created through public registration. Use the
provisioning CLI:

```bash
LIBRARIAN_NAME="Library Admin" \
LIBRARIAN_EMAIL="librarian@example.com" \
LIBRARIAN_PASSWORD="a-strong-password" \
npm run create-librarian
```

Or pass flags:

```bash
npm run create-librarian -- \
  --name "Library Admin" \
  --email "librarian@example.com" \
  --password "a-strong-password"
```

The command validates input, hashes the password, creates a `LIBRARIAN` user,
and refuses to overwrite an existing email. Run it only in a trusted
environment where the credentials are not exposed in shell history or logs.

## Configuration reference

Server configuration is validated with Zod in `server/src/config/env.js`.

| Variable            | Purpose                                            | Default          |
| ------------------- | -------------------------------------------------- | ---------------- |
| `PORT`              | API port                                           | `4000`           |
| `DATABASE_URL`      | PostgreSQL connection string                       | required         |
| `CLIENT_ORIGIN`     | Allowed browser origin for CORS                    | required         |
| `JWT_SECRET`        | JWT signing secret, at least 32 characters         | required         |
| `SESSION_TTL_HOURS` | Session lifetime                                   | `8`              |
| `COOKIE_NAME`       | httpOnly session cookie name                       | `lms_session`    |
| `FINE_PER_DAY`      | Fine rate in NPR                                    | `5`              |
| `LOAN_PERIOD_DAYS`  | Default loan period when no due date is supplied   | `14`             |
| `MAX_ACTIVE_LOANS`  | Maximum concurrent active loans per student        | `3`              |
| `APP_TIMEZONE`      | Timezone used to determine overdue calendar days   | `Asia/Kathmandu` |

The frontend can optionally use `VITE_API_URL`; by default it requests `/api`,
which the Vite development proxy forwards to the API.

## API overview

All responses use `{ "data": ... }` and paginated responses also include
`meta`. Errors use
`{ "error": { "code": "...", "message": "...", "details": [...] } }`.

| Method and path                    | Access            | Purpose                              |
| ---------------------------------- | ----------------- | ------------------------------------ |
| `POST /api/auth/register`          | Public            | Register a student                   |
| `POST /api/auth/login`             | Public            | Start a session                      |
| `POST /api/auth/logout`            | Authenticated     | Clear the session cookie             |
| `GET /api/auth/me`                 | Authenticated     | Current user                         |
| `GET /api/books`                   | Authenticated     | List/search books and availability   |
| `GET /api/books/:id`               | Authenticated     | Book details                         |
| `POST/PUT/DELETE /api/books`       | Librarian         | Manage inventory                     |
| `GET /api/borrow-requests`         | Authenticated     | Students see their own; librarians all |
| `POST /api/borrow-requests`        | Student           | Submit a request                     |
| `PATCH /api/borrow-requests/:id/approve` | Librarian   | Reserve a copy                       |
| `PATCH /api/borrow-requests/:id/reject`  | Librarian   | Reject a pending request             |
| `PATCH /api/borrow-requests/:id/cancel`  | Student     | Cancel own pending request           |
| `GET /api/loans`                   | Authenticated     | Students see their own; librarians all |
| `GET /api/loans/overdue`           | Librarian         | Active overdue loans                 |
| `POST /api/loans/issue`            | Librarian         | Issue an approved reserved copy      |
| `POST /api/loans/:id/return`       | Librarian         | Return a loan and calculate a fine   |
| `GET /api/students`                | Librarian         | Student list/search                  |
| `GET /api/students/:id`            | Librarian         | Student detail with loan history     |
| `GET /api/dashboard/student`       | Student           | Student dashboard data               |
| `GET /api/dashboard/librarian`     | Librarian         | Library-wide operational totals      |

## Testing

Backend tests use a real PostgreSQL database, not mocks. Create
`server/.env.test` with a separate database:

```bash
cp server/.env.example server/.env.test
```

Set at least:

```dotenv
NODE_ENV=test
DATABASE_URL=postgresql://lms:your-database-password@localhost:5432/library_test?schema=public
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=replace-with-at-least-32-random-characters
```

The Vitest global setup applies Prisma migrations automatically. Each test
truncates the test database before running, so never point `.env.test` at
development or production data.

Run the suite from the repository root:

```bash
npm test
```

Current coverage includes:

- Registration, login, logout, session cookies, and role-based authorization.
- Book CRUD, ISBN uniqueness, inventory changes, and archive-on-history.
- Request creation, duplicate prevention, cancellation, approval, rejection.
- Reservation-to-loan issuance and return.
- Fine calculation, including stored daily rate and overdue days.
- Student and librarian dashboards.
- Concurrency constraints for active copies and approved reservations.

Latest verified result: **32 backend tests passed (4 test files)**.

Frontend checks:

```bash
npm run lint
npm run build
```

Both currently pass with no lint warnings or errors.

During development the complete workflow was also exercised in a headless
browser against the seeded database: student registration → catalog search →
request → librarian approval → issue → return → student history. The responsive
layout was checked at desktop and a 390 px mobile viewport.

## Production notes

- Use HTTPS. In production the session cookie is marked `secure`, and the API
  only accepts the configured `CLIENT_ORIGIN`.
- Set a strong `JWT_SECRET` and database password; never commit `.env` files.
- Run `npm run db:migrate:deploy` as part of deployment before starting the API.
- Set `SEED_*` variables only for a local/demo seed. Provision real librarians
  with `npm run create-librarian`.
- Build the frontend with `npm run build`; serve `client/dist` from a static host
  and point requests at the API, or serve it behind the same reverse proxy.
- Back up PostgreSQL and check the health endpoint from your deployment
  platform.

## Troubleshooting

- **`ECONNREFUSED 5432`** — PostgreSQL is not running, or the port differs.
- **`Can't reach database server`** — check `DATABASE_URL`, credentials, and the
  database name.
- **API starts but frontend shows a network error** — confirm the API is on
  `4000` and Vite is proxying `/api`.
- **`JWT_SECRET must be at least 32 characters`** — regenerate the secret with
  `openssl rand -hex 32`.
- **Tests fail before running** — verify `server/.env.test` exists and points to
  the dedicated `library_test` database.
- **Port 5432 already in use with Docker** — stop the local PostgreSQL service
  or change `POSTGRES_PORT` and the port in `DATABASE_URL`.

## Scope

This project implements the academic SRS workflow: catalog browsing, requests,
reservations, physical-copy lending, returns, fines, and role-based dashboards.
It does not implement online payments, external identity providers, email
notifications, or advanced analytics.
