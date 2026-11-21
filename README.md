# Smart Biometric Attendance & Payroll Management System

[![Node.js](https://img.shields.io/badge/Node.js-v20+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-v19-blue.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-v6-purple.svg)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3.4-38bdf8.svg)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Database-Supabase%20%2F%20PostgreSQL-3ecf8e.svg)](https://supabase.com/)
[![ESP32](https://img.shields.io/badge/Microcontroller-ESP32%20DevKit%20V1-red.svg)](https://www.espressif.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A complete, production-ready, full-stack attendance and automated payroll web platform seamlessly integrated with an **ESP32 DevKit V1** and an **R307 / AS608 optical fingerprint sensor**. Designed specifically for small-to-medium businesses such as factories, workshops, warehouses, commercial offices, and retail chains.

---

## 🌟 Key System Capabilities

### 1. Smart Hardware Integration (ESP32 + R307 + 16x2 I2C LCD)
- **High-Speed Biometric Verification:** Fast 1:N fingerprint search directly on the optical prism.
- **Auto Shift Detection:** First scan of the day triggers **Check-In**; subsequent scan performs **Check-Out** with exact hours worked.
- **Audio-Visual Feedback:**
  - **Success:** Green LED ON (1.5s), short beep (150ms), LCD shows employee name, punch time, and status.
  - **Access Denied:** Red LED ON (2.0s), triple warning beeps, LCD displays *"Access Denied / Unknown Finger"*.
- **Over-The-Air Fingerprint Enrollment:** Admin can trigger biometric enrollment remotely from the web dashboard; ESP32 enters interactive 2-step enrollment mode and stores templates directly into flash memory slots (1–127).

### 2. Automated Attendance Engine
- Configurable **Grace Periods** (default 15 mins) for late arrivals.
- Automatic **Half-Day** (worked between 4h and 8h) and **Full-Day** (> 8h) status calculations.
- Early departure detection based on configured shift end timings.
- Manual attendance override for administrative adjustments.

### 3. Automated Payroll Engine
- **Dual Compensation Models:**
  - **Daily Wage Structure:**  
    $$\text{Salary} = (\text{Present Days} \times \text{Daily Wage}) + (\text{Half Days} \times 0.5 \times \text{Daily Wage}) + \text{Bonus} - \text{Deductions}$$
  - **Monthly Fixed Structure:**  
    $$\text{Per Day Salary} = \frac{\text{Monthly Salary}}{\text{Working Days (e.g. 26)}}$$  
    $$\text{Salary} = (\text{Present Days} + \text{Half Days} \times 0.5) \times \text{Per Day Salary} + \text{Bonus} - \text{Deductions}$$
- **One-Click Payslip Generation:** Generates downloadable official PDF payslips (via jsPDF & autoTable) and supports instant printing.
- Status toggle: `Paid` vs `Pending` with disbursement tracking.

### 4. Realtime Dashboard & Glassmorphic UI
- **Socket.IO Realtime Sync:** Live stream of check-ins and check-outs across all connected administrative dashboards with pop-up notification toasts.
- **7 Core Stat Cards:** Total Employees, Present Today, Absent Today, Late Employees, Attendance Percentage, Total Salary This Month, Pending Salary.
- **Visual Analytics:** Stacked Bar Daily Attendance Chart, Paid vs Pending Donut Chart, and Department Distribution Pie Chart.
- **Dark / Light Theme:** Instant glassmorphic theme toggle with local preference persistence.
- **Export Formats:** Full PDF generation, Excel (`.xlsx`) spreadsheets, and native browser printing.

---

## 🏗️ System Architecture

```text
  +-----------------------+                    +------------------------+
  |    ESP32 Hardware     |                    |    React 19 Frontend   |
  |  - R307 Fingerprint   |                    |  - Vite + TailwindCSS  |
  |  - 16x2 I2C LCD       |                    |  - Chart.js Analytics  |
  |  - Dual LEDs + Buzzer |                    |  - PDF / Excel Export  |
  +-----------+-----------+                    +-----------+------------+
              |                                            |
   HTTP REST  | (x-api-key)                     WebSockets | (Socket.IO)
   POST / GET |                                 JWT Bearer | REST API
              v                                            v
  +---------------------------------------------------------------------+
  |                         Node.js Backend                             |
  |   - Express REST Controllers & Middleware                           |
  |   - Socket.IO Realtime Broadcast Server                             |
  |   - Attendance & Wage Calculation Engine                            |
  |   - Dual Storage Driver: Supabase PostgreSQL + Local Auto-Fallback  |
  +----------------------------------+----------------------------------+
                                     |
                       Supabase Client (Service Role)
                                     v
  +---------------------------------------------------------------------+
  |                       Supabase / PostgreSQL                         |
  |   Tables: admins | employees | attendance | payroll | settings      |
  +---------------------------------------------------------------------+
```

---

## 🔌 Hardware Wiring Specification

| Component | Component Pin | ESP32 Pin | Voltage / Notes |
|---|---|---|---|
| **R307 Optical Sensor** | VCC (Red) | **VIN (5V)** | External 5V 2A recommended |
| | GND (Black) | **GND** | Common Ground |
| | TXD (Yellow/White) | **GPIO 16 (RX2)** | UART2 Receive |
| | RXD (Green) | **GPIO 17 (TX2)** | UART2 Transmit |
| **16x2 I2C LCD** | VCC | **VIN (5V)** | LCD Power Supply |
| | GND | **GND** | Common Ground |
| | SDA | **GPIO 21** | I2C Data |
| | SCL | **GPIO 22** | I2C Clock |
| **Green LED** | Anode (+) | **GPIO 18** | via 220Ω resistor to GND |
| **Red LED** | Anode (+) | **GPIO 19** | via 220Ω resistor to GND |
| **Active Buzzer** | Positive (+) | **GPIO 5** | Negative (-) to GND |

*For complete pinout schematics and diagrams, refer to [hardware/wiring_diagram.md](file:///e:/attendence%20system%20for%20industry%20,%20product/hardware/wiring_diagram.md).*

---

## 🚀 Quick Start Guide

### 1. Database Setup (Supabase)
1. Log into your [Supabase Dashboard](https://supabase.com/) and create a new project.
2. Open the **SQL Editor** tab.
3. Paste and run the complete schema script located at:
   - [database/schema.sql](file:///e:/attendence%20system%20for%20industry%20,%20product/database/schema.sql)
4. (Optional) Run the seed script to preload sample employees and records:
   - [database/seed.sql](file:///e:/attendence%20system%20for%20industry%20,%20product/database/seed.sql)
5. Copy your **Project URL** and **service_role secret key** from `Project Settings` -> `API`.

> **Note on Offline Testing:**  
> If you start the backend without Supabase credentials, it automatically activates an **intelligent local JSON storage engine** pre-seeded with sample data so you can test all features immediately without any external dependency!

---

### 2. Backend Setup
1. Open a terminal in the `backend/` directory:
   ```bash
   cd backend
   npm install
   ```
2. Configure `.env` (or customize the pre-configured `.env`):
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   JWT_SECRET=super_secure_jwt_secret_change_in_production_2026
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   HARDWARE_API_KEY=esp32_biometric_device_secret_2026
   ```
3. Start the backend server:
   ```bash
   npm start
   ```
   *The server runs at: `http://localhost:5000`*

---

### 3. Frontend Setup
1. Open a terminal in the `frontend/` directory:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *Open your browser at: `http://localhost:5173`*

---

### 4. Admin Login Credentials
- **Email:** `admin@system.com`
- **Password:** `admin123`
*(A 1-click "Use Demo Admin Credentials" button is provided on the login page for rapid access).*

---

### 5. ESP32 Arduino Firmware Upload
1. In Arduino IDE, install the required libraries:
   - `Adafruit Fingerprint Sensor Library`
   - `LiquidCrystal_I2C`
   - `ArduinoJson` (v6 or v7)
2. Open `hardware/esp32_attendance_system/esp32_attendance_system.ino`.
3. Update your WiFi SSID, Password, and your computer's local IP address:
   ```cpp
   const char* WIFI_SSID        = "Your_WiFi_SSID";
   const char* WIFI_PASSWORD    = "Your_WiFi_Password";
   const char* BACKEND_BASE_URL = "http://192.168.1.100:5000";
   const char* DEVICE_API_KEY   = "esp32_biometric_device_secret_2026";
   ```
4. Connect the ESP32 via USB and click **Upload**.

---

## 🧪 Simulation & Testing (Without Hardware)
If you do not have physical ESP32 or sensor modules connected:
1. **Simulate Attendance Punch:**  
   Click the **"Test Fingerprint Punch"** button in the top navigation bar. It randomly selects an employee from the directory and triggers a live check-in / check-out with realistic timestamps and working hours.
2. **Simulate Remote Enrollment:**  
   Navigate to the **Enrollment** page, select any employee, and click **"Simulate Hardware Steps"**. The application will walk through the multi-stage optical capture animation and save the newly assigned fingerprint slot.

---

## 📁 Repository Directory Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/             # Environment, Socket.IO, Supabase client
│   │   ├── controllers/        # Auth, Employee, Attendance, Payroll, Reports, Dashboard, Settings, Hardware
│   │   ├── middleware/         # JWT Auth, ESP32 API Key verification, Error Handler
│   │   ├── routes/             # Modular Express routers
│   │   ├── services/           # DB Service (Supabase + Local fallback), Shift & Wage Calculators
│   │   └── server.js           # Server entry point
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/         # Navbar, Sidebar, StatCard, Modal, Skeleton
│   │   │   ├── charts/         # Attendance Bar, Payroll Donut, Department Distribution
│   │   │   ├── employee/       # Add/Edit Form Modal, Profile Details Modal
│   │   │   ├── attendance/     # Manual Attendance Adjustment Modal
│   │   │   └── payroll/        # Printable & Downloadable PDF Payslip Modal
│   │   ├── context/            # AuthContext, ThemeContext, SocketContext
│   │   ├── pages/              # Dashboard, Employees, Attendance, Enrollment, Payroll, Reports, Settings, Login
│   │   ├── services/           # Axios API Client
│   │   ├── App.jsx             # Protected Router Setup
│   │   ├── main.jsx            # React 19 Root
│   │   └── index.css           # Glassmorphism & Tailwind styles
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── database/
│   ├── schema.sql              # Supabase / PostgreSQL DDL with RLS & Triggers
│   └── seed.sql                # Seed data (Admin, Employees, Settings, Punches)
├── hardware/
│   ├── esp32_attendance_system/
│   │   └── esp32_attendance_system.ino # Complete ESP32 Arduino Firmware
│   ├── wiring_diagram.md       # Pinout connections, BOM, and ASCII schematic
│   └── hardware_guide.md       # Flashing guide, Arduino libraries, troubleshooting
├── docs/
│   └── API_DOCUMENTATION.md    # Comprehensive REST & Socket.IO specification
└── README.md
```

---

## 📄 License
This project is open-source and licensed under the MIT License.
