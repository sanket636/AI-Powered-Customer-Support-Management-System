# AI-Powered Customer Support & Ticket Management System

A runnable full-stack portfolio project built with **FastAPI, React, PostgreSQL, Redis, Celery, JWT, and Docker**.

## Features
- Customer, agent, and admin roles
- JWT registration and login
- Create, view, update, assign, and manage support tickets
- Ticket priority, category, status, and activity history
- Rule-based ticket sentiment/category/priority analysis (works without an external AI key)
- Optional Gemini-powered response suggestions
- Dashboard statistics
- WebSocket ticket notifications
- Redis + Celery background task example
- Swagger API documentation
- Docker Compose setup

> This is a portfolio/demo application. It is not intended to store real customer data or production credentials.

## Run with Docker (recommended)
1. Install Docker Desktop and start it.
2. Copy `.env.example` to `.env`.
3. From this folder run:
   ```bash
   docker compose up --build
   ```
4. Open:
   - Frontend: http://localhost:5173
   - API docs: http://localhost:8000/docs
   - API health: http://localhost:8000/health

The backend creates its tables automatically on first start.

## Run locally without Docker
### Backend
```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```
The local backend defaults to SQLite if `DATABASE_URL` is not set. For local Redis/Celery features, start Redis separately.

### Frontend
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Frontend uses `/api` and Vite proxies it to `http://localhost:8000`.

## Demo account
Register through the UI. To create an admin, register normally and then change the user's `role` to `admin` in the database. Never expose this shortcut in a public production system.

## Main API routes
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/tickets`
- `POST /api/tickets`
- `GET /api/tickets/{ticket_id}`
- `PATCH /api/tickets/{ticket_id}`
- `POST /api/tickets/{ticket_id}/assign`
- `GET /api/dashboard/stats`
- `GET /api/analytics/overview`
- `WS /ws/notifications?token=<JWT>`

## Project structure
```text
backend/
  app/
    api/       # API routers
    core/      # configuration, security
    services/  # ticket intelligence and notifications
    models.py, schemas.py, database.py, main.py
  requirements.txt
frontend/
  src/
  package.json
docker-compose.yml
```

## Notes
- Ticket intelligence has a deterministic local fallback, so the project runs without an AI provider key.
- Add `GEMINI_API_KEY` in `.env` to enable AI-generated reply suggestions.
- The WebSocket endpoint is a lightweight demo notification channel. For multi-instance production deployments, use a Redis pub/sub manager.
- Change `SECRET_KEY`, configure HTTPS, add migrations, rate limits, audit controls, and proper email delivery before any real deployment.
