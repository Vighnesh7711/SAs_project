# SRMS Server

Express + MongoDB backend for the project.

## Setup

1. Create `.env` in `server/`:

```
MONGODB_URI=<your mongodb uri>
PORT=5000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173
```

2. Install and run:

```
cd server
npm install
npm run dev
```

3. Health check:

```
GET http://localhost:5000/api/health
```

Notes:
- If `MONGODB_URI` is missing, the server starts but skips DB connection.

