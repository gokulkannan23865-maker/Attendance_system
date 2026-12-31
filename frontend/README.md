# Biometric Attendance & Payroll Frontend (Vercel Ready)

React 19 + Vite + Tailwind CSS + Chart.js + Framer Motion + Socket.IO Client dashboard.

## Environment Variables
Copy `.env.example` to `.env`:
```env
VITE_API_URL=https://your-backend.onrender.com/api
VITE_SOCKET_URL=https://your-backend.onrender.com
```

## Installation & Run
```bash
npm install
npm run dev      # Local development (http://localhost:5173)
npm run build    # Production build (dist/)
npm run preview  # Preview production build
```

## Deploy to Vercel
1. Push repository to GitHub.
2. Import the project in **Vercel**.
3. Set **Root Directory** to `frontend`.
4. **Framework Preset:** Vite
5. **Build Command:** `npm run build`
6. **Output Directory:** `dist`
7. Add Environment Variables:
   - `VITE_API_URL` = `https://your-render-backend.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://your-render-backend.onrender.com`
8. Click **Deploy** (`vercel.json` handles SPA client-side routing automatically).

## Troubleshooting
- **404 on Page Refresh:** Ensure `frontend/vercel.json` is committed so all routes rewrite to `/index.html`.
- **Network / Login Error:** Verify `VITE_API_URL` points to your live Render URL ending with `/api`.
