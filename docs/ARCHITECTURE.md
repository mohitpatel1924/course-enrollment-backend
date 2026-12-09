# System Architecture

## Overview

The backend follows a layered architecture that separates
HTTP request handling, input validation, business logic
and database operations.

This structure makes the application easier to maintain,
test and extend.

## Architecture Diagram

```mermaid
flowchart TD
    A[Client or API Consumer] --> B[Express REST API]
    B --> C[Routes]
    C --> D[Authentication and Authorization]
    D --> E[Controllers and Zod Validation]
    E --> F[Business Logic Services]
    F --> G[Prisma ORM]
    G --> H[(PostgreSQL Database)]
    F --> I[Utility Functions]
    I --> J[PDFKit Certificate Generator]
    E -. Error .-> K[Global Error Handler]
    F -. Error .-> K
    K --> L[JSON Error Response]
```

Public endpoints bypass authentication when it is
not required.

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| TypeScript | Type-safe backend development |
| Express.js | REST API framework |
| PostgreSQL | Relational database |
| Prisma | ORM and database migrations |
| JWT | Token-based authentication |
| bcrypt | Password hashing |
| Zod | Request validation |
| PDFKit | PDF certificate generation |
| Vitest | Unit testing |
| Supertest | API integration testing |
| Playwright | End-to-end API testing |
| Git | Version control |

## Project Layers

### Routes

Define API endpoints and connect requests to
middleware and controllers.

### Middleware

Handles authentication, role-based authorization
and centralized error handling.

### Controllers

Process incoming requests, validate input and
return HTTP responses.

### Services

Contain business logic, database transactions
and application-specific rules.

### Validators

Define request validation schemas using Zod.

### Utilities

Provide reusable functions for password hashing,
JWT handling, discount calculation, slug generation,
state transitions and certificate generation.

### Database

PostgreSQL stores application records while Prisma
handles database queries and migrations.

## Request Lifecycle

```mermaid
sequenceDiagram
    participant Client
    participant Route
    participant Middleware
    participant Controller
    participant Service
    participant Database

    Client->>Route: HTTP Request
    Route->>Middleware: Verify access if required
    Middleware->>Controller: Authorized request
    Controller->>Controller: Validate input
    Controller->>Service: Execute business logic
    Service->>Database: Prisma query or transaction
    Database-->>Service: Database result
    Service-->>Controller: Processed result
    Controller-->>Client: HTTP response
```

## Security Measures

- Passwords are hashed using bcrypt.
- Protected endpoints require JWT authentication.
- Role-based authorization restricts administrative actions.
- Zod validates incoming request data.
- Helmet provides security-related HTTP headers.
- Prisma handles parameterized database operations.
- Students can access only their own protected records.
- Sensitive configuration is stored in environment variables.

## Testing Strategy

Unit tests verify individual utility functions.

Integration tests verify REST APIs and database operations.

End-to-end tests verify complete application workflows
through a running HTTP server.

Database-backed tests use a separate PostgreSQL database
to protect development records.