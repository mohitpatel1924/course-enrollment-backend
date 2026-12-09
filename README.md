# Course & Enrollment Backend — Staffing

A REST API backend for managing courses, staffing services,
student enrollments, discount coupons and completion certificates.

Developed as part of my Full Stack Web Development Internship
at MaMo TechnoLabs LLP.

## Project Overview

This project provides a backend system where students can
browse courses, apply discount coupons, enroll in courses
and download certificates after successful completion.

Administrators can manage courses, staffing services,
coupons and student enrollment statuses.

The application focuses on secure authentication,
data consistency, input validation, maintainable code
and automated testing.

## Features

### Authentication and Authorization

- Student registration and login
- JWT-based authentication
- Secure password hashing using bcrypt
- Role-based access control
- Protected API endpoints

### Course Management

- Create, retrieve, update and deactivate courses
- Course searching, filtering and sorting
- Pagination support
- Public access to active courses

### Staffing Services

- Create and manage staffing services
- Public service listings
- Optional service pricing
- Soft deletion

### Enrollment Management

- Student course enrollment
- Duplicate enrollment prevention
- Enrollment status management
- Enrollment history tracking
- Secure price calculation
- Transaction-based enrollment creation

### Coupon Management

- Percentage and fixed discounts
- Coupon expiration and activation dates
- Minimum purchase requirements
- Maximum discount limits
- Course-specific coupons
- Coupon usage limits
- Transaction-based coupon redemption

### Certificate Management

- Certificate generation after course completion
- Unique certificate numbers
- Duplicate certificate prevention
- Downloadable PDF certificates
- Ownership-based access control

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| TypeScript | Type-safe development |
| Express.js | REST API framework |
| PostgreSQL | Relational database |
| Prisma | ORM and migrations |
| JWT | Authentication |
| bcrypt | Password security |
| Zod | Input validation |
| PDFKit | PDF certificate generation |
| Vitest | Unit testing |
| Supertest | Integration testing |
| Playwright | End-to-end API testing |

## System Architecture

```mermaid
flowchart TD
    A[Client] --> B[Express Routes]
    B --> C[Middleware]
    C --> D[Controllers]
    D --> E[Services]
    E --> F[Prisma ORM]
    F --> G[(PostgreSQL)]
    E --> H[Utility Functions]
    H --> I[PDF Certificate]
```

The application follows a layered architecture that
separates request handling, business logic and
database operations.

## Project Structure

```text
course-enrollment-backend/
├── docs/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── controllers/
│   ├── generated/
│   ├── middlewares/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── types/
│   ├── utils/
│   ├── validators/
│   ├── app.ts
│   └── server.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── .env.test.example
├── package.json
├── prisma7.config.ts
├── playwright.config.ts
├── vitest.config.ts
├── vitest.integration.config.ts
├── tsconfig.json
└── README.md
```

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- Node.js 22.12+ or a compatible newer version
- npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/mohitpatel1924/course-enrollment-backend.git

cd course-enrollment-backend
```

### 2. Install Dependencies

```bash
npm ci
```

### 3. Create PostgreSQL Database

```bash
createdb course_enrollment_db
```

### 4. Configure Environment Variables

```bash
cp .env.example .env
```

Update the database username, database password if required,
JWT secret and administrator credentials in the `.env` file.

Generate a secure JWT secret using:

```bash
openssl rand -hex 32
```

### 5. Apply Database Migrations

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

### 6. Generate Prisma Client

```bash
npx prisma generate --config prisma7.config.ts
```

### 7. Seed the Database

```bash
npm run seed
```

The seed script creates sample users, courses, staffing
services, coupons, enrollments and certificate records.

Seed data is intended for local development and demonstration.

### 8. Start Development Server

```bash
npm run dev
```

The server runs at:

```text
http://localhost:5001
```

Health check:

```text
GET /api/health
```

## API Overview

| Module | Base Endpoint |
|---|---|
| Health | /api/health |
| Authentication | /api/auth |
| Courses | /api/courses |
| Staffing Services | /api/services |
| Enrollments | /api/enrollments |
| Coupons | /api/coupons |
| Certificates | /api/certificates |

The application provides 30 REST API endpoints
across these modules.

For detailed request examples, permissions and response
formats, refer to the API documentation.

## Enrollment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> CONFIRMED
    PENDING --> CANCELLED
    CONFIRMED --> IN_PROGRESS
    CONFIRMED --> CANCELLED
    IN_PROGRESS --> COMPLETED
    IN_PROGRESS --> CANCELLED
    COMPLETED --> [*]
    CANCELLED --> [*]
```

Only valid status transitions are allowed.

Every status change is recorded in the enrollment history.

Certificates can be generated only after successful
course completion.

## Coupon Example

| Description | Amount |
|---|---:|
| Original Course Price | 5000 |
| Coupon Discount | 10% |
| Discount Amount | 500 |
| Final Price | 4500 |

Coupon validation previews the discount without consuming
coupon usage.

Actual coupon redemption takes place during enrollment
creation within a database transaction.

## Automated Testing

The project includes unit, integration and end-to-end
API tests.

| Testing Type | Framework | Test Cases |
|---|---|---:|
| Unit | Vitest | 56 |
| Integration | Supertest | 39 |
| End-to-End | Playwright | 5 |
| Total | | 100 |

### Configure Test Database

Create a separate PostgreSQL database:

```bash
createdb course_enrollment_test_db
```

Create the test environment file:

```bash
cp .env.test.example .env.test
```

Update the database credentials inside `.env.test`.

Apply migrations to the test database:

```bash
DATABASE_URL="postgresql://YOUR_USERNAME@localhost:5432/course_enrollment_test_db?schema=public" npx prisma migrate deploy --config prisma7.config.ts
```

Replace YOUR_USERNAME and add database credentials if required.

### Run Unit Tests

```bash
npm run test:unit
```

### Run Integration Tests

```bash
npm run test:integration
```

### Run End-to-End Tests

```bash
npm run test:e2e
```

### Run All Tests

```bash
npm run test:all
```

### View Playwright Report

```bash
npm run test:e2e:report
```

Integration and end-to-end tests use a separate database
to avoid modifying development records.

## Production Build

Compile the TypeScript application:

```bash
npm run build
```

Start the compiled application:

```bash
npm start
```

## Security

- Password hashing using bcrypt
- JWT-based authentication
- Role-based authorization
- Request validation using Zod
- Secure HTTP headers using Helmet
- Database constraints and transactions
- Ownership-based resource access
- Environment-based configuration

## Technical Documentation

- [REST API Documentation](docs/API.md)
- [Database ER Diagram](docs/ER-DIAGRAM.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Business Rules](docs/BUSINESS-RULES.md)

## Future Improvements

- Swagger/OpenAPI interactive documentation
- Refresh token authentication
- Email notifications
- Payment gateway integration
- Public certificate verification
- Administrative dashboard
- Docker-based deployment
- Rate limiting and production monitoring

## Learning Outcomes

During this project, I gained practical experience in
designing relational databases, developing secure REST APIs,
implementing business rules, managing database transactions,
generating PDF documents and writing automated tests.

The project also helped me understand how to organize
a backend application into maintainable and reusable modules.

## Developer

**Mohit Patel**

B.Tech Information Technology

Parul University

Full Stack Web Development Intern

MaMo TechnoLabs LLP

GitHub: [mohitpatel1924](https://github.com/mohitpatel1924)