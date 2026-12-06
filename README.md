# Notes App

Full-stack Notes application built as part of the 10Pearls Shine Program, Cohort 10 (MERN assignment for Mufeedullah Rind).

## Tech Stack

- Backend: Node.js, Express, TypeScript, Pino (logging)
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

Open `.env` and set your MySQL values (`DB_USER`, `DB_PASSWORD`, etc.). Never commit the `.env` file.

### 3. Install and run

```bash
npm install
npm run dev
```

The server runs on `http://localhost:5000`.

Health check: `GET /health` returns `{"status":"ok"}`

## Project Status

- [x] Backend setup (Express, TypeScript, Pino)
- [x] Database schema (MySQL: users, notes)
- [ ] Authentication
- [ ] Notes CRUD APIs
- [ ] Global error handling
- [ ] Unit tests
- [ ] React frontend
- [ ] SonarQube 