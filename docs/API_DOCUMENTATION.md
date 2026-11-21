# Smart Biometric Attendance & Payroll Management System
## REST API & WebSockets Specification

Base URL: `http://localhost:5000/api`  
WebSockets Endpoint: `ws://localhost:5000`  
Standard Response Format: `application/json`

---

## 1. Authentication Endpoints

### 1.1 Admin Login
- **Endpoint:** `POST /api/auth/login`
- **Access:** Public
- **Request Body:**
  ```json
  {
    "email": "admin@system.com",
    "password": "admin123"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "token": "eyJhbGciOiJIUzI1NiIsInR...",
    "admin": {
      "id": "adm-001",
      "name": "System Administrator",
      "email": "admin@system.com",
      "role": "admin"
    }
  }
  ```

### 1.2 Get Current Admin Profile
- **Endpoint:** `GET /api/auth/me`
- **Access:** Protected (`Bearer <JWT>`)
- **Headers:** `Authorization: Bearer <token>`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "admin": {
      "id": "adm-001",
      "name": "System Administrator",
      "email": "admin@system.com",
      "role": "admin"
    }
  }
  ```

---

## 2. Employee Management Endpoints
*All routes require `Authorization: Bearer <token>` header.*

### 2.1 Get Employee Directory
- **Endpoint:** `GET /api/employees`
- **Query Parameters:**
  - `search` (string): Search term matching name, employee_id, phone
  - `department` (string): Filter by department
  - `status` (string): `active` | `inactive` | `terminated`
  - `salary_type` (string): `monthly` | `daily`
  - `page` (number, default: 1)
  - `limit` (number, default: 50)
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "emp-uuid-1",
        "employee_id": "EMP001",
        "name": "Rajesh Sharma",
        "phone": "+91 98111 22233",
        "email": "rajesh.sharma@apex.com",
        "department": "Production",
        "joining_date": "2023-01-15",
        "fingerprint_id": 1,
        "salary_type": "monthly",
        "daily_salary": 0,
        "monthly_salary": 35000,
        "status": "active"
      }
    ],
    "pagination": { "total": 5, "page": 1, "limit": 50, "totalPages": 1 }
  }
  ```

### 2.2 Get Next Available Fingerprint Slot
- **Endpoint:** `GET /api/employees/next-fingerprint-id`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "nextFingerprintId": 6
  }
  ```

### 2.3 Create New Employee
- **Endpoint:** `POST /api/employees`
- **Request Body:**
  ```json
  {
    "employee_id": "EMP006",
    "name": "Kavita Sen",
    "phone": "+91 98765 11122",
    "email": "kavita.sen@apex.com",
    "department": "Packaging",
    "address": "Flat 302, Green Valley, Noida",
    "joining_date": "2026-11-21",
    "fingerprint_id": 6,
    "salary_type": "daily",
    "daily_salary": 920.00,
    "monthly_salary": 0,
    "status": "active"
  }
  ```

### 2.4 Update Employee
- **Endpoint:** `PUT /api/employees/:id`
- **Response (200 OK):** Returns updated employee object.

### 2.5 Delete Employee
- **Endpoint:** `DELETE /api/employees/:id`
- **Response (200 OK):** `{ "success": true, "message": "Employee deleted successfully." }`

---

## 3. Biometric & Attendance Endpoints

### 3.1 Submit Biometric Scan Punch (ESP32 Integration)
- **Endpoint:** `POST /api/attendance/biometric`
- **Access:** Hardware API Key (`x-api-key: esp32_biometric_device_secret_2026`) OR Bearer Token
- **Request Body:**
  ```json
  {
    "fingerprint_id": 1
  }
  ```
- **Response on Check-In (200 OK):**
  ```json
  {
    "success": true,
    "action": "CHECK_IN",
    "employee": {
      "employee_id": "EMP001",
      "name": "Rajesh Sharma",
      "department": "Production"
    },
    "attendance": {
      "date": "2026-11-21",
      "check_in": "2026-11-21T08:55:00.000Z",
      "status": "Present",
      "is_late": false
    },
    "time": "08:55 AM",
    "message": "Welcome, Rajesh Sharma! Check-in recorded at 08:55 AM.",
    "lcd_line1": "Rajesh Sharma",
    "lcd_line2": "IN: 08:55 OK",
    "beep": 1,
    "led": "green"
  }
  ```

- **Response on Check-Out (200 OK):**
  ```json
  {
    "success": true,
    "action": "CHECK_OUT",
    "employee": {
      "employee_id": "EMP001",
      "name": "Rajesh Sharma",
      "department": "Production"
    },
    "attendance": {
      "date": "2026-11-21",
      "check_out": "2026-11-21T18:05:00.000Z",
      "working_hours": 9.17,
      "status": "Present"
    },
    "working_hours": 9.17,
    "message": "Goodbye, Rajesh Sharma! Check-out recorded. Hours worked: 9.17h.",
    "lcd_line1": "Rajesh Sharma",
    "lcd_line2": "OUT: 18:05 9.2h",
    "beep": 1,
    "led": "green"
  }
  ```

- **Response on Access Denied / Unknown Finger (404 Not Found):**
  ```json
  {
    "success": false,
    "message": "Access Denied: Fingerprint not recognized.",
    "lcd_line1": "Access Denied",
    "lcd_line2": "Unknown Finger",
    "beep": 3,
    "led": "red"
  }
  ```

### 3.2 Today's Attendance Summary
- **Endpoint:** `GET /api/attendance/today`
- **Response (200 OK):** Returns summary counts (present, late, half-day, absent) and detailed employee records.

### 3.3 Historical Attendance Query
- **Endpoint:** `GET /api/attendance/history`
- **Query Parameters:** `startDate`, `endDate`, `date`, `department`, `status`, `employee_id`

### 3.4 Manual Attendance Override
- **Endpoint:** `POST /api/attendance/manual`
- **Request Body:**
  ```json
  {
    "employee_id": "EMP003",
    "date": "2026-11-21",
    "check_in": "2026-11-21T09:00:00",
    "check_out": "2026-11-21T18:00:00",
    "status": "Present",
    "remarks": "Manual approval by Supervisor"
  }
  ```

---

## 4. Hardware Heartbeat & Remote Enrollment Endpoints

### 4.1 Device Heartbeat Ping
- **Endpoint:** `POST /api/hardware/ping`
- **Headers:** `x-api-key: esp32_biometric_device_secret_2026`
- **Request Body:**
  ```json
  {
    "ip": "192.168.1.105",
    "rssi": -55,
    "sensor_ok": true,
    "free_heap": 218940,
    "version": "1.0.0-PROD"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "serverTime": "2026-11-21T12:00:00.000Z",
    "pendingEnrollment": null
  }
  ```

### 4.2 Start Fingerprint Enrollment
- **Endpoint:** `POST /api/hardware/enroll/start`
- **Request Body:** `{ "employee_id": "EMP006", "fingerprint_id": 6 }`

### 4.3 Poll Enrollment Command (Called by ESP32)
- **Endpoint:** `GET /api/hardware/enroll/poll`

### 4.4 Complete Enrollment (Called by ESP32)
- **Endpoint:** `POST /api/hardware/enroll/complete`
- **Request Body:**
  ```json
  {
    "success": true,
    "employee_id": "EMP006",
    "fingerprint_id": 6,
    "message": "Fingerprint enrolled and saved successfully!"
  }
  ```

---

## 5. Payroll Management Endpoints

### 5.1 Generate / Recalculate Monthly Payroll
- **Endpoint:** `POST /api/payroll/generate`
- **Request Body:** `{ "month": 11, "year": 2026 }`
- **Calculation Rules:**
  - **Daily Wage:**  
    `Gross = (Present Days × Daily Wage) + (Half Days × Daily Wage × 0.5)`  
    `Net = Gross + Bonus - Deductions`
  - **Monthly Salary:**  
    `Per Day Salary = Monthly Salary ÷ Working Days (e.g. 26)`  
    `Gross = (Present Days + Half Days × 0.5) × Per Day Salary`  
    `Net = Gross + Bonus - Deductions`

### 5.2 Get Payroll Records
- **Endpoint:** `GET /api/payroll?month=11&year=2026`

### 5.3 Toggle Payment Status
- **Endpoint:** `PUT /api/payroll/:id`
- **Request Body:** `{ "status": "Paid", "bonus": 500, "deductions": 0 }`

### 5.4 Get Full Payslip Object
- **Endpoint:** `GET /api/payroll/payslip/:employee_id/:month/:year`

---

## 6. Realtime WebSockets (Socket.IO Events)

Connect to: `ws://localhost:5000`

### Client to Server:
- `join:admin`: Subscribes socket client to administrative event channel.

### Server to Client Broadcasts:
- `attendance:update`:
  Emitted immediately when an employee punches in or out on the ESP32.
  ```json
  {
    "type": "CHECK_IN",
    "attendance": { "employee_id": "EMP001", "status": "Present", "check_in": "..." },
    "employee": { "name": "Rajesh Sharma", "department": "Production" },
    "timestamp": "2026-11-21T08:55:00.000Z"
  }
  ```
- `enrollment:status`:
  Broadcasts interactive registration stage transitions (`waiting_for_device`, `place_finger`, `remove_finger`, `place_again`, `success`).
- `hardware:status`:
  Broadcasts ESP32 connectivity state and diagnostic metrics.
