# Database Design

The Course Enrollment Backend uses PostgreSQL as its
relational database and Prisma as its ORM.

The database is designed to maintain data integrity,
prevent duplicate records, and manage relationships
between users, courses, enrollments, coupons and certificates.

## Entity Relationship Diagram

```mermaid
erDiagram

    USER ||--o{ ENROLLMENT : creates
    USER ||--o{ ENROLLMENT_HISTORY : changes
    COURSE ||--o{ ENROLLMENT : contains
    COURSE o|--o{ COUPON : supports
    ENROLLMENT ||--o| COUPON_REDEMPTION : has
    COUPON ||--o{ COUPON_REDEMPTION : records
    ENROLLMENT ||--o| CERTIFICATE : receives
    ENROLLMENT ||--o{ ENROLLMENT_HISTORY : maintains

    USER {
        uuid id PK
        string name
        string email UK
        string passwordHash
        enum role
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    COURSE {
        uuid id PK
        string title
        string slug UK
        string description
        decimal price
        int duration
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    SERVICE {
        uuid id PK
        string title
        string slug UK
        string description
        decimal price
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    ENROLLMENT {
        uuid id PK
        uuid userId FK
        uuid courseId FK
        enum status
        decimal originalPrice
        decimal discount
        decimal finalPrice
        datetime enrolledAt
        datetime completedAt
        datetime updatedAt
    }

    COUPON {
        uuid id PK
        string code UK
        enum discountType
        decimal discountValue
        decimal minPurchase
        decimal maxDiscount
        int usageLimit
        int usedCount
        datetime startsAt
        datetime expiresAt
        boolean isActive
        uuid courseId FK
        datetime createdAt
        datetime updatedAt
    }

    COUPON_REDEMPTION {
        uuid id PK
        uuid couponId FK
        uuid enrollmentId FK
        decimal discountAmount
        datetime redeemedAt
    }

    CERTIFICATE {
        uuid id PK
        string certificateNumber UK
        uuid enrollmentId FK
        datetime issuedAt
    }

    ENROLLMENT_HISTORY {
        uuid id PK
        uuid enrollmentId FK
        enum previousStatus
        enum newStatus
        uuid changedBy FK
        string remarks
        datetime changedAt
    }
```

## Database Tables

| Table | Purpose |
|---|---|
| users | Stores student and administrator accounts |
| courses | Stores course information |
| services | Stores staffing and recruitment services |
| enrollments | Manages student course enrollments |
| coupons | Stores discount rules and usage limits |
| coupon_redemptions | Records coupon usage |
| certificates | Stores issued certificate records |
| enrollment_history | Tracks enrollment status changes |

## Database Constraints

- Every user must have a unique email address.
- Every course and service must have a unique slug.
- Every coupon must have a unique code.
- A student cannot enroll in the same course twice.
- An enrollment can have only one coupon redemption.
- An enrollment can have only one certificate.
- Every certificate must have a unique certificate number.
- Foreign key constraints protect related records.
- Monetary values use decimal precision.

## Database Design Decisions

Staffing services are managed independently from courses.

Enrollment prices are stored at the time of enrollment
so that future course price changes do not affect
existing enrollment records.

Enrollment history provides an audit trail of
status changes.

Coupon redemption and enrollment creation are handled
within a database transaction to maintain consistency.

Courses and staffing services use soft deletion to
preserve existing records.