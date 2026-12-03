# EventPulse — High-Concurrency Event Ticketing Engine

[![EventPulse CI](https://github.com/okemwabrian/ticketing-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/okemwabrian/ticketing-engine/actions/workflows/ci.yml)
![Java](https://img.shields.io/badge/Java-21-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.2-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-3.13-FF6600?style=flat-square&logo=rabbitmq&logoColor=white)
![Testcontainers](https://img.shields.io/badge/Testcontainers-Verified-2496ED?style=flat-square&logo=docker&logoColor=white)

A production-grade backend engine built for high-concurrency event ticket reservations. Engineered to prevent double-booking race conditions under spike traffic using multi-layer caching, atomic distributed locks, optimistic database locking, idempotent APIs, and post-commit asynchronous event processing.

---

## System Architecture

```mermaid
flowchart TB
    Client["REST Client / Frontend"] --> Security["Spring Security 7<br/>(Stateless JWT Filter + RBAC)"]
    Security --> API["REST Controllers<br/>(Strict Java Record DTOs + @Valid)"]

    subgraph Core["Application Core (Spring Boot 4.2)"]
        API --> EventSvc["Event & Venue Service"]
        API --> BookingSvc["Booking & Seat-Hold Engine"]
        Sweeper["@Scheduled Hold Sweeper<br/>(60s Race-Safe Cleanup)"] --> PG
    end

    EventSvc -- "@Cacheable / @CacheEvict" --> Caffeine[("Caffeine L1 Cache<br/>(Sub-ms Hot Reads)")]
    EventSvc --> PG[("PostgreSQL 18<br/>(Flyway V1–V2 + @Version)")]

    BookingSvc -- "1. SET NX EX 600" --> Redis[("Redis 7<br/>(Distributed Seat Locks)")]
    BookingSvc -- "2. @Transactional Commit" --> PG
    BookingSvc -- "3. Post-Commit Event" --> RMQ["RabbitMQ Topic Exchange<br/>(ticketing.events.exchange)"]

    RMQ --> Worker["Async Ticket Worker<br/>(QR Generation & Email Dispatch)"]
```

---

## How Double-Booking Is Prevented (3-Layer Concurrency Defense)

When thousands of users request the same VIP seat simultaneously, **EventPulse** enforces consistency across three layers:

```mermaid
sequenceDiagram
    autonumber
    actor UserA as Attendee A
    actor UserB as Attendee B
    participant API as BookingService
    participant Redis as Redis Lock Store
    participant DB as PostgreSQL (@Version)
    participant MQ as RabbitMQ Worker

    par Concurrent Seat Hold Requests
        UserA->>API: POST /bookings/hold (Seat #1, Idempotency-Key: A1)
        UserB->>API: POST /bookings/hold (Seat #1, Idempotency-Key: B1)
    end

    API->>Redis: SET seat:lock:1 userA NX EX 600
    Redis-->>API: OK (Lock Acquired)
    API->>Redis: SET seat:lock:1 userB NX EX 600
    Redis-->>API: nil (Lock Rejected)
    API-->>UserB: 409 Conflict (Seat currently held)

    API->>DB: UPDATE seats SET status='HELD', version=version+1
    DB-->>API: Committed (201 Created — 10-min Hold)

    UserA->>API: POST /bookings/{id}/confirm
    API->>DB: UPDATE bookings='CONFIRMED', seats='BOOKED'
    DB-->>API: Transaction Committed
    API->>Redis: DEL seat:lock:1
    API->>MQ: Publish booking.confirmed (Post-Commit)
    API-->>UserA: 200 OK (Confirmed)
    MQ->>MQ: Generate Unique QR Ticket & Queue Receipt
```

1. **Idempotency Keys (`Idempotency-Key` header):** Safe network retries return the existing hold response instead of creating duplicate bookings or charging users twice.
2. **Atomic Redis Distributed Locks (`SET NX EX 600`):** Blocks contending threads in memory within sub-milliseconds before hitting PostgreSQL connection pools. Partial multi-seat locks roll back automatically if any requested seat is unavailable.
3. **Database Optimistic Locking (`@Version`):** Even if a distributed lock expires at the exact millisecond two transactions commit, Hibernate's version check rejects the stale write with `409 Conflict`.

---

## Key Engineering Highlights

* **Zero Hidden N+1 Queries:** Configured `spring.jpa.open-in-view=false` globally and applied `@EntityGraph` across event and booking repositories to fetch associations in single SQL `LEFT JOIN` queries.
* **Post-Commit Asynchronous Messaging:** `BookingEventPublisher` dispatches `booking.confirmed` payloads to RabbitMQ only *after* the PostgreSQL transaction commits—eliminating ghost QR tickets on transaction rollbacks.
* **Race-Safe Hold Expiration:** A 60-second `@Scheduled` background job reclaims expired `PENDING` bookings while verifying `expiresAt` timestamps so newly acquired holds are never overwritten.
* **Hardened Stateless Security:** Custom `JwtAuthenticationFilter` paired with role-based access control (`ATTENDEE`, `ORGANIZER`, `ADMIN`), BCrypt adaptive password hashing, privilege-escalation guards on registration, and clean `401 Unauthorized` vs. `403 Forbidden` JSON responses.
* **Centralized Error Contract:** `@RestControllerAdvice` normalizes validation failures (`400`), missing resources (`404`), authorization errors (`403`), and seat/version collisions (`409`) into a single `ApiErrorResponse` schema.

---

## Database Schema (`ticketing_db`)

Schema evolution is strictly managed by **Flyway** (`ddl-auto: validate`) with explicit foreign-key indexing:

| Table | Purpose | Key Constraints & Features |
| :--- | :--- | :--- |
| `users` | Accounts & credentials | Unique normalized `email`, BCrypt `password_hash`, `role` enum |
| `venues` | Physical event locations | Name, address, city, country, maximum `capacity` |
| `events` | Scheduled & published shows | Foreign keys to `venues` & `users`, lifecycle `status` |
| `seats` | Per-event seat inventory | `row_label`, `seat_number`, `seat_type`, `price`, `held_until`, `@Version` |
| `bookings` | Reservation headers | Unique `idempotency_key`, `total_amount`, `expires_at`, `status` |
| `booking_items` | Reserved seats per booking | Links `bookings` to `seats` with locked-in `unit_price` |

---

## REST API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register as `ATTENDEE` or `ORGANIZER` and receive JWT |
| `POST` | `/api/v1/auth/login` | Public | Authenticate credentials and issue signed Bearer JWT |
| `GET` | `/api/v1/auth/me` | Authenticated | Retrieve current user profile from `SecurityContext` |
| `POST` | `/api/v1/venues` | `ORGANIZER`, `ADMIN` | Create a new venue |
| `GET` | `/api/v1/venues` | Public | List all registered venues |
| `POST` | `/api/v1/events` | `ORGANIZER`, `ADMIN` | Create a draft (`SCHEDULED`) event at a venue |
| `PATCH` | `/api/v1/events/{id}/publish` | Event Owner, `ADMIN` | Publish event and evict Caffeine L1 cache entry |
| `GET` | `/api/v1/events?page=0&size=10` | Public | Browse paginated `PUBLISHED` events |
| `GET` | `/api/v1/events/{id}` | Public | Fetch event details (served from Caffeine L1 cache) |
| `POST` | `/api/v1/events/{id}/seats` | Event Owner, `ADMIN` | Batch-generate a row of priced seats (`VIP`, `STANDARD`) |
| `GET` | `/api/v1/events/{id}/seats` | Public | View real-time seat availability |
| `POST` | `/api/v1/bookings/hold` | Authenticated | Place a 10-minute distributed hold (`Idempotency-Key` required) |
| `POST` | `/api/v1/bookings/{id}/confirm` | Booking Owner | Confirm payment, mark seats `BOOKED`, trigger QR worker |
| `GET` | `/api/v1/bookings/me` | Authenticated | List user's booking history with seat details |

---

## Local Setup & Running Tests

### 1. Prerequisites
* Java 21+ & Maven Wrapper (`./mvnw`)
* PostgreSQL 18 running locally with database `ticketing_db`
* Docker (for Redis, RabbitMQ, and Testcontainers)

### 2. Start Infrastructure Services
```bash
docker compose up -d
```
*(RabbitMQ Management UI is available at `http://localhost:15672` with credentials `guest` / `guest`.)*

### 3. Configure Environment Secrets
Create a `.env` file in the project root (excluded from Git):
```env
DB_PASSWORD=1417
JWT_SECRET=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
```

### 4. Run Unit & Multi-Threaded Testcontainers Suite
Spins up isolated PostgreSQL, Redis, and RabbitMQ containers, applies Flyway migrations, and executes a multi-threaded `CountDownLatch` race test against the seat-hold engine:
```bash
./mvnw test
```

### 5. Start the Server & Run End-to-End HTTP Tests
```bash
./mvnw spring-boot:run
```
Open Swagger UI at `http://localhost:8080/swagger-ui/index.html` to explore and interact with the API. Use **Authorize** to provide a JWT for protected endpoints.

Open `api-tests.http` in VS Code (with the **REST Client** extension) to execute the full authentication, RBAC, event publishing, seat-hold race conflict (`409`), and async booking confirmation flow.
