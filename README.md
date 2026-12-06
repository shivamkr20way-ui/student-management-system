# Student Management System

A React dashboard and Express/MongoDB API for managing student records. All authenticated users can create, view, update, and delete student records.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB

## Local development

1. Install backend dependencies with `npm install`.
2. Install frontend dependencies with `npm --prefix client install`.
3. Copy `.env.example` to `.env` or add its settings to your existing `.env`.
4. Set `MONGO_URI`, a random `JWT_SECRET` of at least 32 bytes, and a private `ADMIN_REGISTRATION_SECRET`.
5. Start the API with `npm run dev:server`.
6. In another terminal, start Vite with `npm run dev:client`.

Vite forwards `/api` requests to the local backend. The backend health endpoint is `GET /api/health`.

Register through the dashboard and sign in to manage student records. New accounts are students by default. To create an account with the admin role, provide the `ADMIN_REGISTRATION_SECRET` as the admin setup key during registration. The role does not affect student CRUD permissions. Never expose the setup key in a public deployment or commit it to source control.

When the database has no student records, the server inserts six sample students that match the student schema. Existing student records are left unchanged. Any signed-in account can use **Add Student**, **Edit**, and **Delete** from the Students page.

## API

Login returns a bearer token. The frontend keeps the token in session storage and sends it with student API requests.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public, rate limited |
| GET | `/api/students` | Authenticated |
| GET | `/api/students/:id` | Authenticated |
| POST | `/api/students` | Authenticated |
| PUT | `/api/students/:id` | Authenticated |
| DELETE | `/api/students/:id` | Authenticated |

Student fields are `name`, `email`, `age`, `marks`, `city`, and `department`. Age must be an integer from 1 to 120; marks must be from 0 to 100.

`GET /api/students` supports `search`, `city`, `department`, `marksGreaterThan`, `ageFrom`, `ageTo`, `sort=marks`, `order=asc|desc`, `page`, and `limit`. Pagination defaults to page 1 and limit 10; the maximum limit is 100.

## Production

Set `NODE_ENV=production` and configure the production MongoDB URI and secrets. Build the dashboard with `npm run build`, then start the server with `npm start`. The server serves the built dashboard and API from the same origin. Terminate TLS at HTTPS in your hosting platform. Set `TRUST_PROXY=true` only when running behind one trusted reverse proxy.

The authentication rate limit uses an in-memory store. For multiple server instances, configure a shared rate-limit store before deploying them.

Run backend tests with `npm test`, frontend lint with `npm --prefix client run lint`, and the production build with `npm run build`.
