# EduTrack - Student Management System

A small full stack project for managing student records. The backend is a
Node.js + Express + MongoDB API with JWT login and two roles (admin and
student). A plain HTML/CSS/JavaScript dashboard is served alongside the API
at `/app`.

## What it does

- Email and password registration and login. Passwords are hashed with
  bcrypt (12 salt rounds); a successful login returns a JWT valid for 2 hours.
- An authentication middleware guards every student route, and the role is
  read fresh from the database on each request.
- Student records hold name, email, age, marks, city and department.
- Admins can add, update and delete records. Students can only view them.
- List endpoint supports filtering by city or department, marks above a
  value, an age range, sorting by marks (ascending or descending) and
  pagination.

## API

| Method | Endpoint | Access | Purpose |
|--------|----------|--------|---------|
| GET | `/health` | public | Service and database status |
| POST | `/api/auth/register` | public | Create a student (view-only) account |
| POST | `/api/auth/login` | public | Log in, returns a JWT |
| GET | `/api/auth/me` | logged in | Current user profile |
| GET | `/api/students` | logged in | List, search, filter, sort, paginate |
| GET | `/api/students/:id` | logged in | One student |
| POST | `/api/students` | admin | Add a student |
| PUT | `/api/students/:id` | admin | Update any subset of fields |
| DELETE | `/api/students/:id` | admin | Delete a student |

Send the token as `Authorization: Bearer <token>`.

### Query parameters for `GET /api/students`

- `city`, `department` - case-insensitive partial match
- `marksGt` - only students with marks strictly above this value
- `minAge`, `maxAge` - inclusive age range
- `sort=asc|desc` - sort by marks
- `page`, `limit` - pagination (defaults 1 and 10, limit max 100)

Example: `/api/students?city=patna&marksGt=60&sort=desc&page=1&limit=10`

## Running locally

1. Install Node.js 18+ and have a MongoDB connection string ready
   (MongoDB Atlas or a local server).
2. `npm install`
3. Copy `.env.example` to `.env` and fill in `MONGO_URI` and `JWT_SECRET`.
4. `npm run seed` to create the admin account (from `ADMIN_*` values in
   `.env`) and a few demo students.
5. `npm start`, then open `http://localhost:4000/app`.

## Environment variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Secret used to sign login tokens |
| `ADMIN_NAME` | seed only | Display name of the first admin |
| `ADMIN_EMAIL` | seed only | Email of the first admin |
| `ADMIN_PASSWORD` | seed only | Password of the first admin |
| `PORT` | no | Listen port, default 4000 |

## Project layout

```
src/
  server.js            entry point, wires middleware and routes
  db.js                MongoDB connection helper
  seed.js              creates the first admin and demo students
  models/              User and Student mongoose models
  middleware/auth.js   requireAuth and requireAdmin
  routes/              auth and student routers
public/                the dashboard (HTML, CSS, JS) served at /app
```

## Deploying on Render (free tier)

Create a **Web Service** from this repo with:

- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/health`
- Environment variables: `MONGO_URI`, `JWT_SECRET`, `ADMIN_NAME`,
  `ADMIN_EMAIL`, `ADMIN_PASSWORD`

After the first deploy, run the seed once from the Render shell
(`npm run seed`) or a one-off job to create the admin account and demo data.

## Demo flow

1. Open `/app`, register a new account - it gets the student role and sees a
   read-only table.
2. Log out, log in as the seeded admin, and add, edit and delete a record.
3. Try the filters: a city, marks above a value, an age range, and sorting
   by marks.
