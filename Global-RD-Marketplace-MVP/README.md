# Global Decentralized R&D and Software Marketplace — MVP

A runnable full-stack MVP for buyers, sellers and researchers.

## Features
- JWT registration/login with buyer, seller, researcher and admin roles
- PostgreSQL persistence for users, projects, bids and milestones
- MongoDB persistence for chat messages and activity events
- Redis caching for marketplace listings and idempotency keys
- Project creation/listing, bidding, bid acceptance, milestones
- Research squads and real-time squad chat via Socket.IO
- Simulated escrow status workflow (no real payments)
- HMAC-SHA256 request-signing middleware example
- Next.js + Tailwind dashboard and marketplace UI

## Requirements
- Docker Desktop (recommended) OR PostgreSQL 16, MongoDB 7 and Redis 7 installed locally
- Node.js 20.9+ and npm

## Quick start (Docker services)
1. Extract this ZIP and open a terminal in `Global-RD-Marketplace`.
2. Copy environment files:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.local.example frontend/.env.local
   ```
   On Windows PowerShell:
   ```powershell
   Copy-Item backend/.env.example backend/.env
   Copy-Item frontend/.env.local.example frontend/.env.local
   ```
3. Start databases:
   ```bash
   docker compose up -d postgres mongo redis
   ```
4. Install dependencies:
   ```bash
   cd backend
   npm install
   cd ../frontend
   npm install
   ```
5. Start the backend in terminal 1:
   ```bash
   cd backend
   npm run dev
   ```
6. Start the frontend in terminal 2:
   ```bash
   cd frontend
   npm run dev
   ```
7. Open http://localhost:3000

Backend API runs at http://localhost:4000. Health check: http://localhost:4000/api/health

## Demo accounts
Register your own account from the UI. To make an admin, register normally, then update that user's role in PostgreSQL:
```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```
Refresh/re-login after changing the role.

## Full Docker deployment
After configuring secrets in `backend/.env`, run:
```bash
docker compose up --build
```
This starts PostgreSQL, MongoDB, Redis, backend and frontend. Frontend is exposed on port 3000.

## Data responsibilities
- PostgreSQL: users, projects, bids, milestones, squads and memberships.
- MongoDB: squad chat messages and activity feed.
- Redis: cached project listing and idempotency records.

## Important security notes
- Change all development secrets before deployment.
- Use HTTPS in production, secure cookies, rate limiting, input validation and managed secrets.
- The HMAC middleware is a server-to-server pattern; never put its shared secret in browser code.
- Escrow is simulated only. Integrate a regulated payment provider and legal/compliance review before handling funds.
- This MVP is a learning/demo foundation, not an audited production marketplace.
