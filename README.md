# Notes App

Full-stack Notes application built for the 10Pearls Shine Program, Cohort 10 (MERN assignment, Mufeedullah Rind). Users can sign up, log in and manage their own private notes with a rich text editor.

## Features

- Signup, login and logout (JWT authentication, bcrypt password hashing)
- Create, edit and delete notes; each user sees only their own
- Rich text editor (TipTap)
- Dashboard, note editor and profile screens
- Search notes by title or content
- Export notes to a JSON file and import them back
- HTTP request and error logging with Pino
- Global exception handling

## Tech Stack

- Backend: Node.js, Express, TypeScript, MySQL (mysql2), Pino
- Frontend: React, TypeScript, Vite, React Router, TipTap
- Testing: Mocha, Chai, Sinon, Supertest (backend); Jest, Testing Library (frontend)
- Code quality: SonarQube Cloud

## Project Structure

```
backend/
  sql/schema.sql   database schema
  src/             routes, controllers, services, repositories, middleware
  test/            backend tests
frontend/
  src/             pages, components, API client
  tests/           frontend tests
```

## Getting Started

### Prerequisites

- Node.js 22.12 or newer
- MySQL Server

### 1. Database

Run `backend/sql/schema.sql` in MySQL (for example in MySQL Workbench). It creates the `notes_app` database with the `users` and `notes` tables.

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Set `DB_USER`, `DB_PASSWORD` and a long random `JWT_SECRET` in `.env` before starting. Never commit this file. If MySQL reports `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` locally, set `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`.

The API runs on `http://localhost:5000`.

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Requests to `/api` are proxied to the backend.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/auth/signup` | Register (`name`, `email`, `password`) |
| POST | `/auth/login` | Log in, returns a token and the user |
| GET | `/notes` | List your notes |
| POST | `/notes` | Create a note |
| GET | `/notes/:id` | Get one note |
| PUT | `/notes/:id` | Update a note |
| DELETE | `/notes/:id` | Delete a note |

All `/notes` endpoints require `Authorization: Bearer <token>`.

## Tests

```bash
cd backend
npm test
```

```bash
cd frontend
npm test
npm test -- --coverage
```

## Code Quality

Analysis results: [SonarQube Cloud project](https://sonarcloud.io/project/overview?id=mrmufeedullah_cohort-10-mern-20494-mufeedullah)

The scan is run manually with `npx @sonar/scan` from the project root, using the settings in `sonar-project.properties`.