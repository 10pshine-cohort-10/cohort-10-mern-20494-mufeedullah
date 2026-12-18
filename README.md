# Notes App

Full-stack Notes application built as part of the 10Pearls Shine Program, Cohort 10 (MERN assignment for Mufeedullah Rind).

## Tech Stack

- Backend: Node.js, Express, TypeScript, Pino (logging)
- Authentication: bcrypt (password hashing), JSON Web Tokens
- Database: MySQL (mysql2)
- Frontend: React.js (coming soon)
- Testing: Mocha/Chai (backend), Jest (frontend) (coming soon)
- Code quality: SonarQube (coming soon)

## Getting Started (Backend)

### 1. Create the database

Make sure MySQL Server is running, then run the script `backend/sql/schema.sql` in MySQL (for example in MySQL Workbench). It creates the `notes_app` database with the `users` and `notes` tables.

### 2. Configure environment variables

```bash
cd backend
cp .env.example .env
```

Open `.env` and set your MySQL values (`DB_USER`, `DB_PASSWORD`, etc.). Also set `JWT_SECRET` to a long random string (and optionally `JWT_EXPIRES_IN`, default `1d`). Never commit the `.env` file.

If MySQL reports `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` on your local machine, set `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` in `.env`.

### 3. Install and run

```bash
npm install
npm run dev
```

The server runs on `http://localhost:5000`.

Health check: `GET /health` returns `{"status":"ok"}`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/auth/signup` | Register a user (`name`, `email`, `password`) |
| POST | `/auth/login` | Log in (`email`, `password`), returns a JWT token and the user |
| POST | `/notes` | Create a note (requires `Authorization: Bearer <token>`) |
| GET | `/notes` | List the logged-in user's notes |
| GET | `/notes/:id` | Get one note |
| PUT | `/notes/:id` | Update a note |
| DELETE | `/notes/:id` | Delete a note |

## Project Status

- [x] Backend setup (Express, TypeScript, Pino)
- [x] Database schema (MySQL: users, notes)
- [x] Authentication (signup, login with JWT)
- [x] Notes CRUD APIs
- [ ] Global error handling
- [ ] Unit tests
- [ ] React frontend
- [ ] SonarQube 