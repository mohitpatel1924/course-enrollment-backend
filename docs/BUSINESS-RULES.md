# Business Rules

## Enrollment State Machine

Every new enrollment begins with the PENDING status.

Administrators can update enrollment statuses only
through valid state transitions.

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

## Allowed State Transitions

| Current Status | Allowed Next Status |
|---|---|
| PENDING | CONFIRMED, CANCELLED |
| CONFIRMED | IN_PROGRESS, CANCELLED |
| IN_PROGRESS | COMPLETED, CANCELLED |
| COMPLETED | None |
| CANCELLED | None |

Completed and cancelled enrollments are terminal states.

Every status change is recorded in enrollment history.

## Enrollment Rules

- Only authenticated students can create enrollments.
- Students can enroll only in active courses.
- Duplicate enrollments are not allowed.
- Course prices are obtained from the database.
- Students cannot directly modify enrollment prices.
- Enrollment status changes require administrator access.
- Completion time is recorded when an enrollment is completed.

## Coupon Rules

A coupon is eligible only when:

- The coupon exists.
- The coupon is active.
- Its start date has been reached.
- Its expiration date has not been reached.
- Its usage limit has not been exhausted.
- The course matches any course-specific restriction.
- The minimum purchase requirement is satisfied.

## Coupon Calculation

Percentage discount:

Discount = Original Price × Percentage / 100

Fixed discount:

Discount = Fixed Discount Amount

Final price:

Final Price = Original Price - Applicable Discount

The maximum discount limit is applied when configured.

The discount cannot exceed the original course price.

Monetary calculations use decimal arithmetic.

### Example

| Item | Amount |
|---|---:|
| Original course price | 5000 |
| Discount percentage | 10% |
| Calculated discount | 500 |
| Final price | 4500 |

## Coupon Redemption Workflow

```mermaid
flowchart TD
    A[Student requests enrollment] --> B[Check active course]
    B --> C[Check duplicate enrollment]
    C --> D{Coupon provided?}
    D -->|No| E[Use original price]
    D -->|Yes| F[Validate coupon]
    F --> G{Coupon eligible?}
    G -->|No| H[Reject request]
    G -->|Yes| I[Calculate discount]
    E --> J[Create enrollment]
    I --> J
    J --> K{Coupon applied?}
    K -->|Yes| L[Record redemption and increment usage]
    K -->|No| M[Create enrollment history]
    L --> M
    M --> N[Commit transaction]
```

Coupon validation does not consume coupon usage.

Coupon usage is recorded when enrollment is created.

Enrollment creation and coupon redemption occur
inside a database transaction.

Cancellation does not restore consumed coupon usage.

## Certificate Rules

- Certificates are available only for completed enrollments.
- Each enrollment can have only one certificate.
- Each certificate has a unique certificate number.
- Repeated generation requests return the existing certificate.
- Students can access only their own certificates.
- Administrators can access all certificates.
- Certificates are generated as downloadable PDF documents.

## Certificate Workflow

```mermaid
flowchart TD
    A[Request certificate] --> B[Verify user access]
    B --> C{Enrollment completed?}
    C -->|No| D[Reject request]
    C -->|Yes| E{Certificate exists?}
    E -->|Yes| F[Return existing certificate]
    E -->|No| G[Generate certificate number]
    G --> H[Store certificate record]
    H --> I[Return certificate details]
    F --> J[PDF download request]
    I --> J
    J --> K[Generate PDF document]
```