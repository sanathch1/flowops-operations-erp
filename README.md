# FlowOps – Operations ERP

A production-oriented full-stack Operations ERP for multi-location inventory, work orders, internal stock transfers, and customer stock reservations.

## Tech Stack
- Frontend: React + TypeScript + Vite
- Backend: Node.js + TypeScript + Express
- Database: PostgreSQL
- Auth: JWT + bcrypt
- Validation: Zod
- Testing: Jest + Supertest
- API docs: Postman collection
- Local DB: Docker Compose

## Modules
1. Authentication and role-based authorization
2. Inventory management
3. Work orders and automatic stock shortage calculation
4. Internal stock transfers
5. Customer orders and safe stock reservation

## Quick Start
1. `docker compose up -d`
2. Copy `backend/.env.example` to `backend/.env`
3. `npm install`
4. `npm run db:init -w backend`
5. `npm run dev`

Demo users are seeded by the database script.

## Required Business Rules
- Available quantity = physical quantity - reserved quantity
- No negative inventory
- No reservation beyond available stock
- Source stock reduces on transfer dispatch
- Destination stock increases only on transfer receipt
- A transfer cannot be received twice
- Restricted operations are protected by backend role checks
