# Notes App

Full-stack Notes application built as part of the 10Pearls Shine Program, Cohort 10 (MERN assignment for Mufeedullah Rind).

## Tech Stack

- Backend: Node.js, Express, TypeScript, Pino (logging)
- Frontend: React.js (coming soon)
- Database: MySQL (coming soon)
- Testing: Mocha/Chai (backend), Jest (frontend) (coming soon)
- Code quality: SonarQube (coming soon)

## Getting Started (Backend)

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The server runs on `http://localhost:5000`.

Health check: `GET /health` returns `{"status":"ok"}`

## Project Status

- [x] Backend setup (Express, TypeScript, Pino)
- [ ] Database schema
- [ ] Authentication
- [ ] Notes CRUD APIs
- [ ] Global error handling
- [ ] Unit tests
- [ ] React frontend
- [ ] SonarQube 