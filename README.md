# EventPass — Event Ticket Booking System

A full-stack, test-driven **Event Ticket Booking System** built with Node.js, Express, TypeScript, MongoDB (with replica-set transactions for concurrency-safe seat reservations), React, Vite, and Tailwind CSS.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [Architecture](#architecture)
5. [Folder Structure](#folder-structure)
6. [Prerequisites](#prerequisites)
7. [MongoDB Configuration](#mongodb-configuration)
8. [Backend Setup](#backend-setup)
9. [Frontend Setup](#frontend-setup)
10. [Environment Variables](#environment-variables)
11. [API Endpoints](#api-endpoints)
12. [Authentication Instructions](#authentication-instructions)
13. [Running Tests](#running-tests)
14. [Test Results](#test-results)
15. [Screenshots](#screenshots)
16. [My AI Usage](#my-ai-usage)
17. [Future Improvements](#future-improvements)

---

## Project Overview

EventPass enables users to discover upcoming events, search and filter by name, venue, category, date range, and price, reserve tickets atomically without overselling under concurrent traffic, and manage or cancel eligible bookings. Administrators have a protected management console to publish events, edit metadata, delete events, and allocate additional seats.

The project was built incrementally using **Test-Driven Development (RED → GREEN → REFACTOR)** across backend and frontend layers.

---

## Features

### Public & Authenticated Users
- **Event Discovery:** Browse upcoming events sorted chronologically with server-side pagination.
- **Search & Filtering:** Search by event name or venue; filter by category, date range (`startDate`/`endDate`), and price range (`minPrice`/`maxPrice`).
- **Event Details & Availability:** View event schedules, venue details, ticket pricing, real-time remaining seats, and automatic **Sold Out** state.
- **Concurrency-Safe Booking:** Select ticket quantities (`>= 1` integer), preview total price before confirming, and reserve seats using atomic MongoDB updates inside replica-set transactions.
- **Price Preservation:** `totalPrice` is captured at booking time so later ticket price updates by admins never alter historical bookings.
- **My Bookings & Cancellation:** View personal booking history (`confirmed` / `cancelled`) and cancel eligible upcoming bookings with automatic seat restoration.

### Administrators
- **Role-Based Access Control:** Admin-only API middleware (`authenticate` + `authorize('admin')`) and frontend route guards (`AdminRoute`).
- **Admin Dashboard:** View event capacity KPIs and manage events from a centralized console.
- **Event Management:** Create events with unique `eventCode`, edit mutable event metadata (protecting seat counts from direct overwrite), delete events, and add seat capacity atomically via `POST /api/events/:id/add-seats`.
- **Safe Admin Seeding:** Environment-driven, idempotent `npm run seed` script with no hardcoded credentials.

---

## Technology Stack

### Backend
- **Runtime & Language:** Node.js (v22+), TypeScript (strict mode)
- **Framework:** Express 5
- **Database:** MongoDB + Mongoose 9 (with replica-set transactions)
- **Auth & Security:** `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`
- **Validation:** Zod v4
- **Testing:** Jest 30, `ts-jest`, Supertest, `mongodb-memory-server` (`MongoMemoryServer` & `MongoMemoryReplSet`)

### Frontend
- **Library & Build Tool:** React 19, TypeScript (strict mode), Vite 8
- **Styling:** Tailwind CSS v4 (light mode only)
- **Routing & HTTP:** React Router v7, Axios
- **Forms & Validation:** React Hook Form, `@hookform/resolvers`, Zod v4
- **Icons:** Lucide React
- **Linting & Testing:** Oxlint, Vitest, React Testing Library, `@testing-library/user-event`, `jsdom`

---

## Architecture

### Backend Layered Architecture
```text
HTTP Request
   │
   ▼
Routes (src/routes/)               ── Endpoint mapping + authenticate/authorize middleware
   │
   ▼
Controllers (src/controllers/)     ── Zod input parsing + HTTP response envelopes
   │
   ▼
Services (src/services/)           ── Business rules, uniqueness checks, MongoDB transactions
   │
   ▼
Repositories (src/repositories/)   ── Mongoose queries & atomic conditional updates
   │
   ▼
Models (src/models/)               ── MongoDB schemas, validation, indexes
```

### Concurrency & Transaction Design
- **Booking (`POST /api/events/:id/book`):** Runs inside `session.withTransaction(...)`. Executes an atomic conditional update (`Event.findOneAndUpdate` checking `availableSeats >= tickets` and `dateTime > now` with `$inc: { availableSeats: -tickets }`) alongside `Booking.create(..., { session })`. Concurrent requests for the last seats either serialize cleanly or fail with `409 Conflict` without overselling.
- **Cancellation (`POST /api/bookings/:id/cancel`):** Runs inside `session.withTransaction(...)`. Verifies booking ownership (`403`), non-cancelled status (`409`), and upcoming event time (`400`), then atomically transitions `status: "confirmed" → "cancelled"` and restores seats via `$inc: { availableSeats: booking.tickets }`.

### Frontend Architecture
- **State & API Layer:** `AuthContext` manages JWT persistence (`localStorage`) and restores sessions on load via `GET /api/auth/me`. Axios request interceptors attach `Authorization: Bearer <token>`.
- **Route Guards:** `ProtectedRoute` restricts `/bookings`; `AdminRoute` restricts `/admin/*` to `role === "admin"`, with admin pages lazy-loaded via `React.lazy` + `Suspense`.
- **Light-Theme Design System:** Reusable UI primitives (`Button`, `Input`, `Select`, `Modal`, `ConfirmModal`, `Pagination`, `Skeleton`, `EmptyState`, `ErrorState`, `ToastContext`) styled consistently on white/slate light surfaces with indigo accents.

---

## Folder Structure

```text
ticket_booking_system/
├── backend/
│   ├── src/
│   │   ├── config/            # env.ts, db.ts
│   │   ├── controllers/       # auth, event, booking controllers
│   │   ├── middlewares/       # authenticate, authorize, errorHandler
│   │   ├── models/            # User, Event, Booking Mongoose models
│   │   ├── repositories/      # user, event, booking data access
│   │   ├── routes/            # health, auth, event, booking routers
│   │   ├── scripts/           # seedAdmin.ts
│   │   ├── services/          # auth, event, booking business logic
│   │   ├── types/             # Express Request.user augmentation
│   │   ├── utils/             # ApiError, ApiResponse, validation helpers
│   │   ├── validators/        # auth, event, booking Zod schemas
│   │   ├── app.ts             # Express app configuration
│   │   └── server.ts          # HTTP server + graceful shutdown
│   ├── tests/
│   │   ├── integration/       # health, auth, events, bookings integration tests
│   │   ├── setup/             # env.ts, globalSetup.ts, db.ts (Server & ReplSet)
│   │   └── unit/              # middleware, util, validator unit tests
│   ├── .env.example
│   ├── jest.config.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── tsconfig.test.json
├── frontend/
│   ├── src/
│   │   ├── api/               # Axios client + auth, events, bookings APIs
│   │   ├── components/
│   │   │   ├── admin/         # EventForm, AddSeatsModal
│   │   │   ├── auth/          # ProtectedRoute, AdminRoute
│   │   │   ├── bookings/      # BookingModal
│   │   │   ├── events/        # EventCard, EventFilters
│   │   │   ├── layout/        # Navbar, AppLayout, AdminLayout
│   │   │   └── ui/            # Reusable design-system primitives & tests
│   │   ├── constants/         # Shared event categories
│   │   ├── context/           # AuthContext
│   │   ├── pages/             # EventsPage, EventDetailsPage, Login, Register, MyBookings, NotFound, admin/*
│   │   ├── test/              # Vitest + RTL setup
│   │   ├── types/             # Shared TypeScript interfaces
│   │   ├── utils/             # authStorage, format helpers
│   │   ├── validators/        # Zod schemas for auth and event forms
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.app.json
│   └── vite.config.ts
├── prompts/                   # Unedited exported AI session logs (see prompts/README.md)
└── README.md
```

---

## Prerequisites

- **Node.js** `v20+` (developed and verified on `v22.18.0`)
- **npm** `v10+`
- **MongoDB** `v6.0+` configured as a **Replica Set** (required at runtime for multi-document transactions during ticket booking and cancellation)
  - Note: Backend tests use `mongodb-memory-server` (`MongoMemoryServer` and `MongoMemoryReplSet`) and do not require an external MongoDB process.

---

## MongoDB Configuration

Because booking and cancellation use MongoDB multi-document transactions, your local or hosted MongoDB instance must run as a replica set:

1. **MongoDB Atlas:** Replica sets are enabled by default in Atlas connection strings.
2. **Local MongoDB Single-Node Replica Set:**
   - Start `mongod` with `--replSet rs0` (e.g., `mongod --replSet rs0 --dbpath /data/db`).
   - Initialize the replica set once in `mongosh`:
     ```javascript
     rs.initiate()
     ```
   - Set `MONGODB_URI=mongodb://localhost:27017/ticket_booking?replicaSet=rs0` in `backend/.env`.

---

## Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB replica-set URI, JWT_SECRET, and admin seed credentials
npm run seed    # Optional: create initial admin user from ADMIN_* env vars
npm run dev     # Starts Express API on http://localhost:5000
```

Production build:
```bash
npm run build
npm start
```

---

## Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev     # Starts Vite dev server on http://localhost:5173
```

Production build:
```bash
npm run build
npm run preview
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` |
| `PORT` | HTTP server port | `5000` |
| `MONGODB_URI` | MongoDB replica-set connection URI | `mongodb://localhost:27017/ticket_booking?replicaSet=rs0` |
| `JWT_SECRET` | Secret used to sign and verify JWTs | `replace_with_64_byte_hex_secret` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `BCRYPT_SALT_ROUNDS` | Bcrypt hashing cost factor | `12` |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:5173` |
| `ADMIN_NAME` | Display name for `npm run seed` | `Admin` |
| `ADMIN_EMAIL` | Admin email for `npm run seed` | `admin@example.com` |
| `ADMIN_PASSWORD` | Admin password for `npm run seed` | `AdminPass123!` |

### Frontend (`frontend/.env`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Base URL for the backend REST API | `http://localhost:5000/api` |

---

## API Endpoints

### Health
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Service status and MongoDB connection state |

### Authentication
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new `user` account and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user profile |

### Events
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/events` | Public | List upcoming events with pagination (`page`, `limit`) |
| `GET` | `/api/events/search` | Public | Search/filter (`q`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `page`, `limit`) |
| `GET` | `/api/events/:id` | Public | Fetch single event details |
| `POST` | `/api/events` | Admin | Create a new event (`availableSeats` initialized to `totalSeats`) |
| `PUT` | `/api/events/:id` | Admin | Update mutable event metadata (seat fields rejected) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically increment `totalSeats` and `availableSeats` |

### Bookings
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/events/:id/book` | Authenticated | Book `tickets` (`>= 1` integer) in an atomic transaction |
| `GET` | `/api/bookings/me` | Authenticated | View the current user's booking history |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Cancel own confirmed upcoming booking and restore seats |

---

## Authentication Instructions

1. Public registration (`POST /api/auth/register` or `/register`) always assigns `role: "user"`; client-supplied roles are ignored.
2. To create an admin user safely:
   - Configure `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `backend/.env`.
   - Run `npm run seed` inside `backend/`.
   - The script hashes the password with bcrypt and skips creation if that email already exists.
3. Authenticated API requests must pass `Authorization: Bearer <token>`.

---

## Running Tests

### Backend Tests (Jest + Supertest + `mongodb-memory-server`)
```bash
cd backend
npm test              # Run all unit & integration tests
npm run test:coverage # Run tests with coverage report
npm run typecheck     # Strict TypeScript check
```

### Frontend Tests (Vitest + React Testing Library)
```bash
cd frontend
npm test              # Run all component & API client tests
npm run lint          # Run oxlint across src/
npm run typecheck     # Strict TypeScript check
npm run build         # Production Vite build
```

---

## Test Results

Observed results from the final verification run (Phase 10 QA):

- **Backend (`jest --runInBand --forceExit --coverage`):**
  - **12 test suites passed, 107 tests passed** (0 failures, 0 skipped)
  - **Coverage:** `93.09%` Statements, `76.78%` Branches, `95.55%` Functions, `93.08%` Lines (`100%` statements/lines across `middlewares`, `models`, `repositories`, `routes`, `utils`, and `validators`)
  - Covers registration, login, `/me`, admin seeding, JWT/role guards, malformed JSON/error handling, event CRUD, unique `eventCode`, search/filters, booking validation, price preservation, cancellation ownership/timing/double-cancel guards, replica-set transaction rollback, and concurrent overselling prevention.
- **Backend TypeScript (`tsc --project tsconfig.json --noEmit` & `build`):** Passed (0 errors).
- **Frontend (`vitest run`):**
  - **6 test files passed, 36 tests passed** (`client.test.ts`, `ui.test.tsx`, `auth.test.tsx`, `events.test.tsx`, `bookings.test.tsx`, `admin.test.tsx`).
- **Frontend Linting & Build:**
  - `oxlint src`: 0 warnings, 0 errors across 51 files.
  - `tsc -b --noEmit`: passed (0 errors).
  - `vite build`: passed with lazy-loaded admin route splitting and zero warnings.

---

## Screenshots

> Add rendered UI screenshots here after starting the local MongoDB replica set, backend (`npm run dev`), and frontend (`npm run dev`):
> - Event Discovery page (`/`)
> - Event Details & Booking Modal (`/events/:id`)
> - My Bookings & Cancellation (`/bookings`)
> - Admin Dashboard & Event Form (`/admin`)

---

## My AI Usage

### Tools & Models Used
- **Kiro IDE (Claude AI):** Used for **Phase 0** (initial inspection) and **Phase 1** (backend Express/TypeScript/Jest foundation, commit `4a68e9a`), plus initial partial files for **Phase 2** before stopping mid-phase.
- **Google Antigravity IDE (Gemini):** Used to diagnose and resolve the Phase 2 stoppage, complete **Phase 2**, and implement **Phases 3–12** following incremental TDD (`RED → GREEN → REFACTOR`) and commit checkpoints.

### How AI Assisted
- **Architecture & Boilerplate:** Structured clean backend separation (`routes → controllers → services → repositories → models`) and modular React components/contexts.
- **TDD Workflow:** Wrote failing unit/integration/component tests before implementing features at each phase.
- **Debugging:** Diagnosed why `mongoose.connect()` hung inside Jest (`mongodb` driver v7 dynamic `import("os")` failing inside Jest's CommonJS VM runtime, resolved via `runtimeAdapters: { os }` in `tests/setup/db.ts`), and configured `MongoMemoryReplSet` with `wiredTiger` for real transaction testing.
- **Documentation:** Drafted structured setup and API documentation based on verified repository files and test output.

### Manual Review & Verification
- Reviewed all architecture plans, diffs, and commit checkpoints before each phase transition.
- Verified Git commits, `.gitignore` rules, and untracked `backend/node_modules` from the initial commit (`d9ba63e`).
- Confirmed test output, TypeScript strict builds, and linting results directly before moving to subsequent phases.

### Impact on Development Speed & Quality
- Significantly accelerated repetitive scaffolding (Zod schemas, CRUD tests, responsive Tailwind light-theme UI components) while keeping strict TypeScript types and automated test coverage high (`107` backend tests, `36` frontend tests).

### Limitations & Issues Identified in AI Output
- **Phase 2 Stoppage & Config Mismatches (Kiro):** Kiro stopped mid-Phase 2 while `register.test.ts` and `login.test.ts` were failing to connect to `mongodb-memory-server` under Jest; additionally, `backend/package.json` lacked `"type": "module"` required by `tsconfig.json`'s `NodeNext` + `verbatimModuleSyntax`, `auth.validator.ts` used Zod v3 `required_error` against Zod v4, and `seedAdmin.ts` was not yet implemented.
- **Test Query & Hook Lint Adjustments (Antigravity):** Several initial React Testing Library queries needed scoping (`within(dialog)` or role-based queries) when multiple elements shared text, and `oxlint` caught synchronous `setState` in `useEffect` / `Date.now()` in render, which were refactored cleanly.

---

## Future Improvements

- Add rate limiting (`express-rate-limit`) on authentication and booking endpoints.
- Add email confirmation / PDF ticket generation upon successful booking.
- Add admin analytics (revenue per event, booking trends) and attendee export (CSV).
- Add Playwright end-to-end tests running against the full Express + MongoDB + React stack.
