# SRMS - Frontend (Vite) and Backend (Express + MongoDB)

This project now has a separate backend under `server/` using Express and MongoDB (Mongoose). The frontend is a Vite + React app in the root `src/` directory.

## Backend setup

1. Create `server/.env` with your values:
   - `PORT=5000`
   - `NODE_ENV=development`
   - `MONGODB_URI=<your mongodb uri>`
   - `ALLOWED_ORIGINS=http://localhost:5173`

2. Install and run the backend:
```bash
cd server
npm install
npm run dev
```

3. Health check:
```bash
curl http://localhost:5000/api/health
```

## Frontend setup

1. Install and run the frontend (project root):
```bash
npm install
npm run dev
```

2. During development, the frontend proxies `/api/*` to `http://localhost:5000` (see `vite.config.js`). Optionally set `VITE_API_BASE_URL` in a root `.env` to override the base URL.

## Providing MongoDB credentials

When ready, provide your MongoDB connection string and place it in `server/.env` as `MONGODB_URI`.https://drive.google.com/drive/folders/17m7w7-qD-OGWOyDj1f3x6P4BXM0tISMB
