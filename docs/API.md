# REST API Documentation

## Overview

The Course Enrollment Backend provides REST APIs for
authentication, course management, staffing services,
enrollments, coupons and certificates.

## Base URL

```text
http://localhost:5001/api
```

## Authentication

Protected endpoints require a valid JWT access token.

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

## User Roles

| Role | Permissions |
|---|---|
| Public | Browse active courses and staffing services |
| STUDENT | Enroll in courses, validate coupons and access own certificates |
| ADMIN | Manage courses, services, coupons and enrollments |

## Health API

| Method | Endpoint | Access |
|---|---|---|
| GET | /health | Public |

## Authentication APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /auth/me | Authenticated |

### Register Student

POST /auth/register

```json
{
  "name": "Test Student",
  "email": "student@example.com",
  "password": "Student@123"
}
```

Expected status: 201 Created

### Login

POST /auth/login

```json
{
  "email": "student@example.com",
  "password": "Student@123"
}
```

Expected status: 200 OK

The response contains user information and a JWT token.

## Course APIs

| Method | Endpoint | Access |
|---|---|---|
| GET | /courses | Public |
| GET | /courses/:id | Public |
| POST | /courses | Admin |
| PATCH | /courses/:id | Admin |
| DELETE | /courses/:id | Admin |

### Create Course

POST /courses

```json
{
  "title": "Full Stack Web Development",
  "description": "Learn frontend and backend development.",
  "price": 5000,
  "duration": 90
}
```

Expected status: 201 Created

### Course Filtering

GET /courses?page=1&limit=10&search=Java

Supported query parameters:

- page
- limit
- search
- minPrice
- maxPrice
- sortBy
- sortOrder

## Staffing Service APIs

| Method | Endpoint | Access |
|---|---|---|
| GET | /services | Public |
| GET | /services/:id | Public |
| POST | /services | Admin |
| PATCH | /services/:id | Admin |
| DELETE | /services/:id | Admin |

### Create Staffing Service

POST /services

```json
{
  "title": "Technical Recruitment",
  "description": "Recruitment support for technical positions.",
  "price": 999
}
```

Expected status: 201 Created

## Enrollment APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | /enrollments | Student |
| GET | /enrollments/my | Student |
| GET | /enrollments | Admin |
| GET | /enrollments/:id | Owner or Admin |
| PATCH | /enrollments/:id/status | Admin |

### Create Enrollment

POST /enrollments

```json
{
  "courseId": "COURSE_UUID",
  "couponCode": "WELCOME10"
}
```

The coupon code is optional.

Expected status: 201 Created

### Update Enrollment Status

PATCH /enrollments/:id/status

```json
{
  "status": "CONFIRMED",
  "remarks": "Enrollment verified by administrator."
}
```

Expected status: 200 OK

## Coupon APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | /coupons | Admin |
| GET | /coupons | Admin |
| GET | /coupons/:id | Admin |
| PATCH | /coupons/:id | Admin |
| DELETE | /coupons/:id | Admin |
| POST | /coupons/validate | Student |

### Create Coupon

POST /coupons

```json
{
  "code": "WELCOME10",
  "discountType": "PERCENTAGE",
  "discountValue": 10,
  "minPurchase": 1000,
  "maxDiscount": 500,
  "usageLimit": 100,
  "startsAt": "2026-12-01T00:00:00Z",
  "expiresAt": "2027-12-31T23:59:59Z"
}
```

Expected status: 201 Created

Use appropriate active dates when creating coupons.

### Validate Coupon

POST /coupons/validate

```json
{
  "code": "WELCOME10",
  "courseId": "COURSE_UUID"
}
```

Expected status: 200 OK

Coupon validation previews the discount without
consuming coupon usage.

## Certificate APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | /certificates | Student or Admin |
| GET | /certificates/my | Student |
| GET | /certificates | Admin |
| GET | /certificates/:id | Owner or Admin |
| GET | /certificates/:id/download | Owner or Admin |

### Generate Certificate

POST /certificates

```json
{
  "enrollmentId": "ENROLLMENT_UUID"
}
```

Expected status:

- 201 for a newly generated certificate.
- 200 if the certificate already exists.
- 409 if the enrollment is not completed.

### Download Certificate

GET /certificates/:id/download

Response content type:

```text
application/pdf
```

## Response Format

### Successful Response

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

The exact data structure depends on the endpoint.

### Error Response

```json
{
  "success": false,
  "message": "Error description"
}
```

## HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request or validation failure |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Conflict or invalid business operation |
| 500 | Internal server error |
| 503 | Database unavailable |