# JobTracker

A MERN full-stack job portal/tracker with **separate Admin and User roles**.

## Project flow

```text
JOB TRACKER
     │
 ┌───┴────┐
 ADMIN    USER
   │        │
   │        ├─ View Jobs
   │        ├─ Search / Filter
   │        ├─ Apply
   │        └─ My Applications
   │              └─ Track Status
   │
   ├─ Manage Jobs
   │   ├─ Add
   │   ├─ Edit
   │   └─ Delete
   │
   └─ Applications
       ├─ View applicants
       └─ Update status
```

## Requirements

- Node.js 18+
- MongoDB local or MongoDB Atlas
- Optional OpenAI API key

## Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/jobtracker
JWT_SECRET=replace_with_a_long_random_secret
OPENAI_API_KEY=

ADMIN_NAME=JobTracker Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_this_admin_password
```

Start the backend:

```bash
npm run dev
```

Create/update the admin account once:

```bash
npm run admin
```

Then use the admin email/password from `.env` to log in.

## Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL, normally:

```text
http://localhost:5173
```

## API

### Authentication
- POST `/api/auth/register`
- POST `/api/auth/login`

### Jobs
- GET `/api/jobs` - logged-in users see active jobs
- GET `/api/jobs/:id` - job details
- GET `/api/jobs/admin/all` - admin only
- POST `/api/jobs` - admin only
- PUT `/api/jobs/:id` - admin only
- DELETE `/api/jobs/:id` - admin only

### Applications
- GET `/api/applications/mine` - current user's applications
- POST `/api/applications` - current user applies
- GET `/api/applications/admin/all` - admin only
- PATCH `/api/applications/:id/status` - admin only

### Analyzer
- POST `/api/analyze`

If no `OPENAI_API_KEY` is provided, the analyzer uses the existing local rule-based fallback.
