# Production Deployment Guide

Complete step-by-step guide to deploy **Juicy Hut Smart Biometric Attendance & Payroll System** to **Supabase + Render + Vercel + ESP32**.

---

## 1. Create Supabase Project
1. Go to [supabase.com](https://supabase.com/) and sign in.
2. Click **New Project**, choose your organization, name it `biometric-attendance`, set a strong database password, and select the nearest region (e.g., `South Asia (Mumbai)`).
3. Wait 1–2 minutes for provisioning.
4. Go to **Project Settings -> API Keys** and note:
   - **Project URL** (`https://<project-id>.supabase.co`)
   - **Secret / Service Role Key** (`sb_secret_...` or `service_role` — **backend only!**)

---

## 2. Run SQL Scripts
1. Open **SQL Editor** in your Supabase Dashboard -> **+ New query**.
2. Run `database/schema.sql`.
3. Run `database/seed.sql` (creates default Admin `admin@system.com` / `admin123` and settings).
4. Optionally run `database/views.sql` for reporting views.

---

## 3. Configure Environment Variables

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=production
FRONTEND_URL=https://your-app.vercel.app
JWT_SECRET=your_long_random_jwt_secret
JWT_EXPIRES_IN=7d
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
HARDWARE_API_KEY=esp32_biometric_device_secret_2026
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=https://your-backend.onrender.com/api
VITE_SOCKET_URL=https://your-backend.onrender.com
```

---

## 4. Deploy Backend to Render
1. Push your repository to GitHub.
2. Log into [render.com](https://render.com/) -> **New + -> Web Service** (or **Blueprint** using `backend/render.yaml`).
3. Connect your GitHub repository.
4. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/`
5. Add all Backend Environment Variables (`PORT`, `NODE_ENV`, `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_URL`, `HARDWARE_API_KEY`).
6. Click **Create Web Service**. Once live, verify `https://your-backend.onrender.com/` returns `API Running`.

---

## 5. Deploy Frontend to Vercel
1. Log into [vercel.com](https://vercel.com/) -> **Add New Project**.
2. Import the same GitHub repository.
3. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variables:
   - `VITE_API_URL` = `https://your-backend.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://your-backend.onrender.com`
5. Click **Deploy**. Update `FRONTEND_URL` on Render with your live Vercel URL.

---

## 6. Configure ESP32
1. Open `esp32/` folder.
2. Copy `esp32/secrets.example.h` to `esp32/secrets.h`.
3. Update `secrets.h`:
   ```cpp
   #define WIFI_NAME      "Your_2.4GHz_WiFi"
   #define WIFI_PASSWORD  "Your_WiFi_Password"
   #define API_BASE_URL   "https://your-backend.onrender.com"
   #define DEVICE_ID      "ESP32-STORE-01"
   #define DEVICE_SECRET  "esp32_biometric_device_secret_2026"
   ```
4. Open `esp32/attendance_system.ino` in Arduino IDE, select **ESP32 Dev Module**, and upload.

---

## 7. Connect Fingerprint Sensor & Peripherals
| Component | Pin | ESP32 Pin |
|---|---|---|
| R307 VCC / GND | Red / Black | VIN (5V) / GND |
| R307 TXD / RXD | Yellow / Green | GPIO 16 / GPIO 17 |
| 16x2 I2C LCD | SDA / SCL | GPIO 21 / GPIO 22 |
| Green LED / Red LED | Anode (+) | GPIO 18 / GPIO 19 (via 220Ω) |
| Active Buzzer | (+) | GPIO 5 |
| Button 1 (Enter) / Button 2 (Leaving) | Pin 1 -> Pin 2 | GPIO 14 -> GND / GPIO 27 -> GND |

---

## 8. Test APIs
1. Health Check: `GET https://your-backend.onrender.com/` -> `API Running`.
2. Detailed Health: `GET https://your-backend.onrender.com/health` -> `{ "status": "healthy" }`.
3. Login: `POST https://your-backend.onrender.com/api/auth/login` with `admin@system.com` / `admin123`.

---

## 9. Test Attendance End-to-End
1. Log into your Vercel Frontend URL.
2. Add an employee under **Employees**.
3. Open **Enrollment**, select the employee, and click **Start Hardware Enrollment**.
4. Place finger twice on the R307 sensor when prompted.
5. Press **Button 1 (Enter)** and scan finger -> Green LED + 1 beep + live toast appears on Dashboard!
6. Press **Button 2 (Leaving)** and scan finger -> Check-out & working hours recorded!

---

## 10. Production Checklist
- [ ] Changed default `JWT_SECRET` to a strong random string
- [ ] Changed default Admin password after first login
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is ONLY in Render backend env (never in Vercel frontend)
- [ ] `esp32/secrets.h` is in `.gitignore` and not committed to GitHub
- [ ] `FRONTEND_URL` on Render matches Vercel URL (CORS verified)
- [ ] `GET /` returns `API Running` on Render
- [ ] `vercel.json` is present in `frontend/` for SPA routing
