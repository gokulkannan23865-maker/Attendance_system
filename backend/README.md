# Biometric Attendance & Payroll Backend (Render Ready)

Production-ready Node.js + Express + Socket.IO + Supabase backend with Helmet, Compression, Rate Limiting, Morgan logging, and JWT authentication.

## Features
- **Security:** `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, JWT authentication, `x-api-key` hardware verification.
- **Realtime:** Socket.IO broadcasts live biometric punches, enrollment stages, and ESP32 online status.
- **Health Check:** `GET /` returns `API Running` (Render health check compatible).

## Environment Variables
Copy `.env.example` to `.env`:
```env
PORT=5000
NODE_ENV=production
FRONTEND_URL=https://your-frontend.vercel.app
JWT_SECRET=your_super_secure_jwt_secret
JWT_EXPIRES_IN=7d
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
HARDWARE_API_KEY=esp32_biometric_device_secret_2026
```

## Installation & Run
```bash
npm install
npm start       # Production
npm run dev     # Development (nodemon)
```

## Deploy to Render
1. Push repository to GitHub.
2. On Render, click **New + -> Web Service** (or use `render.yaml` Blueprint).
3. Set **Root Directory** to `backend`.
4. **Build Command:** `npm install`
5. **Start Command:** `npm start`
6. **Health Check Path:** `/`
7. Add all environment variables (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `FRONTEND_URL`, `HARDWARE_API_KEY`).

## Troubleshooting
- **CORS Blocked:** Ensure `FRONTEND_URL` matches your exact Vercel URL without a trailing slash.
- **Supabase Error:** Ensure you used the `service_role` / `sb_secret_` key (never the `anon` key) and ran all SQL scripts in `database/`.
