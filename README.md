# EventHive – Event & Ticket Booking API

A modular backend for managing community events and ticket reservations, with seat inventory and role-based event organization.

## Links

| Item              | URL                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------- |
| Live API          | https://a2-lovat-nu.vercel.app/                                                         |
| GitHub repository | https://github.com/nurnoby2588/A2                                                       |
| Interview video   | https://drive.google.com/drive/folders/1WpV7w0hGIE-niufCY_MuChE4xqn6918N?usp=drive_link |

## Features

- Signup and login with JWT authentication
- Two roles: `attendee` and `organizer`
- Public event listing with search on title and description
- Organizers create, update and delete their own events
- Ticket booking with seat validation and automatic price calculate
- Booking cancellation that restore seats
- Transaction for booking and cancellation
- Zod validation and centralized error handling

## Tech Stack

Node.js 24.x, TypeScript (strict mode), Express 5, PostgreSQL with the native `pg` driver (raw parameterized SQL, no ORM), bcryptjs, jsonwebtoken, Zod.

## Project Structure

```
src/
├── app.ts
├── server.ts
├── config/          # database and environment
├── middleware/      # auth, validation, error handling
├── utils/           # AppError, response, token and password helpers
└── modules/
    ├── auth/
    ├── event/
    └── booking/
```

Request flow: `route → controller → service → repository`

## Setup

### Prerequisites

- Node.js 24.x
- A PostgreSQL database (NeonDB)

### Installation

```bash
git clone https://github.com/nurnoby2588/A2.git
cd A2
npm install
cp .env.example .env
```

Fill in `.env` with your own values.

### Environment Variables

```env
PORT=4000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

| Variable         | Required | Default | Description                  |
| ---------------- | -------- | ------- | ---------------------------- |
| `PORT`           | No       | `4000`  | Server port                  |
| `DATABASE_URL`   | Yes      | –       | PostgreSQL connection string |
| `JWT_SECRET`     | Yes      | –       | Secret used to sign tokens   |
| `JWT_EXPIRES_IN` | No       | `7d`    | Token lifetime               |

### Run

```bash
npm run dev      # development
npm run build    # production build
npm start        # run the build
```

Database tables are created automatically when the server starts.

## Database Schema

| Table      | Columns                                                                                                                             |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `users`    | id, name, email (unique), password (hashed), role, created_at, updated_at                                                           |
| `events`   | id, title, description, category, date, location, total_seats, available_seats, price, organizer_id → users, created_at, updated_at |
| `bookings` | id, event_id → events, attendee_id → users, tickets_booked, total_price, status, created_at, updated_at                             |

## API Documentation

Base path: `/api/v1`

### Authentication

Protected endpoints accept either header format:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

### Response Format

Success:

```json
{ "success": true, "message": "Operation description", "data": {} }
```

Error (`errors` is included for validation failures):

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be one or more" }]
}
```

### Endpoint Summary

| #   | Method | Endpoint                      | Access           |
| --- | ------ | ----------------------------- | ---------------- |
| 1   | POST   | `/api/v1/auth/signup`         | Public           |
| 2   | POST   | `/api/v1/auth/login`          | Public           |
| 3   | POST   | `/api/v1/events`              | Organizer        |
| 4   | GET    | `/api/v1/events`              | Public           |
| 5   | GET    | `/api/v1/events/:id`          | Public           |
| 6   | PATCH  | `/api/v1/events/:id`          | Owning organizer |
| 7   | DELETE | `/api/v1/events/:id`          | Owning organizer |
| 8   | POST   | `/api/v1/bookings`            | Authenticated    |
| 9   | GET    | `/api/v1/bookings`            | Authenticated    |
| 10  | PATCH  | `/api/v1/bookings/:id/cancel` | Booking owner    |

---

### 1. Register User

`POST /api/v1/auth/signup`

| Field      | Rules                                         |
| ---------- | --------------------------------------------- |
| `name`     | Required, max 150 characters                  |
| `email`    | Required, valid email, max 150 characters     |
| `password` | Required, 6–128 characters                    |
| `role`     | Optional: `attendee` (default) or `organizer` |

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure, `409` email already registered

### 2. Login

`POST /api/v1/auth/login`

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

**200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation failure, `401` invalid email or password

### 3. Create Event

`POST /api/v1/events` (organizer only)

| Field         | Rules                                     |
| ------------- | ----------------------------------------- |
| `title`       | Required, max 255 characters              |
| `description` | Required                                  |
| `category`    | Required, max 150 characters              |
| `date`        | Required, ISO 8601 UTC datetime           |
| `location`    | Required, max 255 characters              |
| `total_seats` | Required, integer, at least 1             |
| `price`       | Required, 0 or more, max 2 decimal places |

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

**201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` validation failure, `401` missing or invalid token, `403` not an organizer

### 4. Get All Events

`GET /api/v1/events`
`GET /api/v1/events?search=TypeScript`

`search` is optional and matches title or description, ignoring case. Results are ordered newest first.

**200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

An empty result returns `"data": []`.

### 5. Get Single Event

`GET /api/v1/events/:id`

**200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id, `404` event not found

### 6. Update Event

`PATCH /api/v1/events/:id` (owning organizer only)

Send at least one of: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

When `total_seats` changes, `available_seats = total_seats - confirmed tickets sold`. A new price applies only to future bookings.

**200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

Errors: `400` validation failure, empty body or seats below tickets sold; `401`; `403` not the owner; `404` event not found

### 7. Delete Event

`DELETE /api/v1/events/:id` (owning organizer only)

An event with confirmed bookings cannot be deleted. Cancelled bookings are removed with the event.

**200 OK**

```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```

Errors: `400` event has confirmed bookings, `401`, `403` not the owner, `404` event not found

### 8. Book Tickets

`POST /api/v1/bookings`

```json
{ "event_id": 1, "tickets_booked": 2 }
```

**201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation failure, insufficient seats or event already passed; `401`; `403` organizer booking own event; `404` event not found

### 9. Get My Bookings

`GET /api/v1/bookings`

Returns only the logged-in user's bookings, newest first.

**200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

Errors: `401` missing or invalid token

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel`

**200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Errors: `400` invalid id or event already passed, `401`, `403` not your booking, `404` booking not found, `409` already cancelled
