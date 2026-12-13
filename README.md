# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built with **Node.js**, **Express.js (JavaScript)**, **PostgreSQL**, **Prisma ORM**, **React (Vite + JavaScript)**, and **Tailwind CSS**, developed using a **Test-Driven Development (TDD)** workflow.

---

## Features

### Authentication & Role-Based Access Control
- User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with `bcryptjs` password hashing and JWT bearer authentication.
- Seeded default **Admin** account (`admin@eventbooking.com` / `Admin@123`) plus standard user registration (`USER` role).

### Events Management
- **Upcoming Events**: Authenticated users can browse all upcoming events ordered chronologically (`GET /api/events`).
- **Search & Multi-Criteria Filtering**: Filter events by name, venue, category, date range, and price range (`GET /api/events/search`).
- **Admin Event Operations**: Create (`POST /api/events`), update (`PUT /api/events/:id`), delete (`DELETE /api/events/:id`), and replenish seat inventory (`POST /api/events/:id/add-seats`).
- **Unique Event Code Enforcement**: Duplicate `eventCode` values on creation or update are rejected with a `409 Conflict` error.

### Ticket Booking & Cancellation
- **Transactional Booking (`POST /api/events/:id/book`)**:
  - Validates whole-number ticket counts (`>= 1`).
  - Prevents booking past/started events or exceeding `seatsAvailable`.
  - Atomically decrements `seatsAvailable` and records `totalPrice = ticketPrice * tickets` at booking time inside a Prisma `$transaction`.
- **My Bookings (`GET /api/bookings/me`)**: Lists all bookings for the logged-in user with status (`confirmed` / `cancelled`), timestamps, and event details.
- **Cancellation (`POST /api/bookings/:id/cancel`)**:
  - Enforces booking ownership (only the user who booked can cancel).
  - Prevents cancelling an already cancelled booking or cancelling after the event starts.
  - Atomically marks the booking `cancelled` and restores tickets to `seatsAvailable`.

---

## Project Structure

```text
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # PostgreSQL schema (User, Event, Booking)
│   │   └── seed.js             # Idempotent Admin + sample events seed
│   ├── src/
│   │   ├── config/             # Environment and Prisma client setup
│   │   ├── controllers/        # Express HTTP request handlers
│   │   ├── middleware/         # JWT authentication, admin guard, error handling
│   │   ├── routes/             # API route definitions
│   │   ├── services/           # Business logic and Prisma transactions
│   │   ├── utils/              # Validators, error classes, serializers, helpers
│   │   ├── app.js              # Express app configuration
│   │   └── server.js           # HTTP server entrypoint
│   └── tests/
│       ├── unit/               # Unit tests (validators, middleware, services)
│       └── integration/        # Supertest API endpoint tests
├── frontend/
│   └── src/
│       ├── api/                # Fetch API client with JWT injection
│       ├── components/         # Navbar, EventCard, SearchFilters, Modals
│       ├── context/            # AuthContext for session management
│       ├── pages/              # Login, Register, EventsDashboard, MyBookings, AdminDashboard
│       └── utils/              # Currency and date formatting helpers
├── prompts/                    # Raw exported AI chat session logs
└── docker-compose.yml          # Local PostgreSQL 16 service
```

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js** (v18+ or v20+ LTS) and **npm**
- **PostgreSQL** (local installation or Docker via `docker-compose.yml`)

### 1. Start PostgreSQL
Using Docker Compose (from the repository root):
```bash
docker compose up -d
```
Or ensure a local PostgreSQL server is running with database `event_booking` and update `backend/.env` if your credentials differ from:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/event_booking?schema=public"
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env   # Skip if .env already exists
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```
The backend API will run at `http://localhost:5000`.

### 3. Frontend Setup
Open a new terminal from the repository root:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The React SPA will run at `http://localhost:5173` (proxying `/api` requests to `http://localhost:5000`).

### Default Admin Credentials
- **Email**: `admin@eventbooking.com`
- **Password**: `Admin@123`

---

## Running Tests & Generating the Test Report

The backend uses **Jest** and **Supertest** with unit and API integration suites covering validators, middleware, auth, events, and bookings.

```bash
cd backend
npm test
```
This executes all tests in `tests/unit/` and `tests/integration/` and generates a coverage report in `backend/coverage/`.

### Latest Test Report
- **Test Suites**: 8 passed, 8 total
- **Tests**: 65 passed, 65 total
- **Coverage**: 93.69% Statements | 77.29% Branches | 98.33% Functions | 94.75% Lines

![Jest Test Suite and Coverage Report](docs/screenshots/test-report.png)

---

## Screenshots

### Upcoming Events Dashboard
![Upcoming Events Dashboard](docs/screenshots/events-dashboard.png)

### My Bookings & Cancellation
![My Bookings Page](docs/screenshots/my-bookings.png)

### Admin Control Center
![Admin Control Center](docs/screenshots/admin-dashboard.png)

### Admin Update Event Modal
![Update Event Modal](docs/screenshots/update-event-modal.png)

---

## My AI Usage

- **AI Tool Used**: Antigravity (powered by Gemini)
- **How I Used It**:
  - Designed the relational PostgreSQL Prisma schema (`User`, `Event`, `Booking`) and REST API architecture matching the assessment specification.
  - Practiced a Red-Green-Refactor TDD workflow by writing Jest unit and Supertest integration tests for validators, auth, event CRUD/search, and atomic booking/cancellation transactions before implementing each service and controller.
  - Built the responsive React + Vite + Tailwind CSS SPA components (`EventsDashboard`, `SearchFilters`, `BookTicketsModal`, `MyBookingsPage`, and `AdminDashboard`).
  - Configured Git commits with descriptive messages and `Co-authored-by` trailers for transparency.
- **Reflection**:
  - Using AI in a structured test-first loop accelerated boilerplate creation and helped catch edge cases early (such as fractional/zero ticket counts, past-event booking/cancellation guards, ownership checks, and transactional race conditions on seat decrements). Reviewing each generated module and keeping backend logic cleanly separated into `routes -> controllers -> services -> utils` kept the codebase maintainable and easy to verify.
