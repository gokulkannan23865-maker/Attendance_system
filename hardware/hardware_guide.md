# ESP32 Biometric Device Firmware Guide

## 1. Prerequisites & Required Arduino Libraries

Before uploading the firmware to your ESP32, install the **Arduino IDE** (v2.x recommended) and configure the ESP32 board package:

1. In Arduino IDE, navigate to: `File` -> `Preferences`
2. Add the following URL to **Additional Boards Manager URLs**:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
3. Open `Tools` -> `Board` -> `Boards Manager`, search for **esp32** by Espressif Systems, and click **Install**.

---

## 2. Installing Required Libraries

Open `Sketch` -> `Include Library` -> `Manage Libraries...` and search for and install:

1. **Adafruit Fingerprint Sensor Library** (by Adafruit) - Version 2.1.0 or higher
2. **LiquidCrystal_I2C** (by Frank de Brabander or Marco Schwartz)
3. **ArduinoJson** (by Benoit Blanchon) - Version 6.x or 7.x

---

## 3. Firmware Configuration

Open `hardware/esp32_attendance_system/esp32_attendance_system.ino` in Arduino IDE and update the following configuration variables:

```cpp
// 1. Your WiFi credentials
const char* WIFI_SSID     = "Your_WiFi_Name";
const char* WIFI_PASSWORD = "Your_WiFi_Password";

// 2. Your Backend Server Address
// Local network test: use your computer's local IP (e.g. http://192.168.1.50:5000)
// Production: use your deployed backend domain (e.g. https://api.yourdomain.com)
const char* BACKEND_BASE_URL = "http://192.168.1.100:5000";

// 3. Security API Key
// Must match HARDWARE_API_KEY set in backend/.env
const char* DEVICE_API_KEY   = "esp32_biometric_device_secret_2026";
```

---

## 4. Flashing the ESP32

1. Connect the ESP32 to your PC using a high-quality micro-USB data cable.
2. Under `Tools` -> `Board`, select **ESP32 Dev Module** (or **DOIT ESP32 DEVKIT V1**).
3. Under `Tools` -> `Port`, select the active COM port (e.g. `COM3` on Windows).
4. Select `Upload Speed`: **921600** or **115200**.
5. Click the **Upload** button (Right Arrow).  
   *(If the IDE displays `Connecting........_____.....`, press and hold the **BOOT** button on your ESP32 for 2 seconds until uploading begins).*

---

## 5. Serial Monitor & Verification

1. Open `Tools` -> `Serial Monitor` and set the baud rate to **115200**.
2. Press the **EN / RST** button on the ESP32.
3. You should observe:
   ```text
   ================================================
     Smart Biometric Attendance & Payroll System   
                  ESP32 Firmware v1.0              
   ================================================
   [WiFi] Connecting to Your_WiFi_SSID....
   [WiFi] Connected Successfully!
   [WiFi] IP Address: 192.168.1.105
   [Sensor] R307 / AS608 Fingerprint Sensor Detected Successfully!
   ```
4. The 16x2 LCD will light up and display:
   ```text
   +----------------+
   |Place Finger... |
   |Apex Solutions  |
   +----------------+
   ```

---

## 6. How Dual Attendance / Enrollment Works

### A. Attendance Mode (Normal Operation)
1. Employee places finger on the optical prism.
2. The sensor flashes blue/red, captures the print, and searches its local template database.
3. If matched, the ESP32 sends a `POST` request to `/api/attendance/biometric` with `{ "fingerprint_id": id }`.
4. The backend:
   - Validates the employee record.
   - Automatically determines if it is a **Check-In** (first punch of the day) or **Check-Out** (second punch).
   - Flags late arrivals or calculates total working hours.
   - Emits a realtime WebSockets alert to all open dashboard screens.
5. The ESP32 triggers:
   - Green LED: ON for 1.5 seconds
   - Buzzer: Short single beep (150ms)
   - LCD: `Rajesh Sharma` on line 1, `IN: 08:55 OK` on line 2.

### B. Remote Fingerprint Enrollment Mode
1. Admin opens the **Fingerprint Enrollment** tab on the web application.
2. Selects an employee and enters an available Fingerprint ID slot (1–127).
3. Clicks **Start Enrollment**.
4. Within seconds, the ESP32 receives the command on its next heartbeat ping.
5. The LCD instructs the user:
   - `Place Finger...` -> Captures sample 1
   - `Remove Finger` -> Prompts removal
   - `Place Same Finger` -> Captures sample 2
   - `Creating Model` -> Sensor merges models and saves to Flash slot.
6. The ESP32 notifies the backend at `/api/hardware/enroll/complete`.
7. The web dashboard immediately updates with a green checkmark and success notification!

---

## 7. Troubleshooting Guide

| Issue | Root Cause | Solution |
|---|---|---|
| LCD shows blank blocks or no text | Contrast pot misadjusted or wrong I2C address | Rotate the small blue potentiometer on the back of the LCD. If still blank, change `LCD_I2C_ADDR` from `0x27` to `0x3F`. |
| `[Sensor ERROR] Check Wiring` | UART wires swapped or loose connection | Ensure Sensor TX (Yellow) goes to ESP32 GPIO 16 (RX2), and Sensor RX (Green) goes to ESP32 GPIO 17 (TX2). |
| WiFi keeps failing to connect | 5GHz network or weak signal | ESP32 only supports 2.4GHz WiFi bands. Ensure SSID is on 2.4GHz. |
| HTTP Error: -1 or Connection Refused | Wrong backend IP address or firewall block | Verify your PC's IP using `ipconfig`. Ensure backend is running on `0.0.0.0` or local IP and Windows Firewall allows inbound connections on port 5000. |
| ESP32 resets when finger is scanned | Inadequate power supply | The optical prism draws brief peak current (~120mA). Power via a 5V 2A adapter. |
