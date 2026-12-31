# ESP32 Modular Firmware (`esp32/`)

Production-grade modular Arduino firmware for ESP32 DevKit V1 + R307/AS608 Fingerprint Sensor + 16x2 I2C LCD + 2 Push Buttons + Status LEDs & Buzzer.

## File Structure
- `attendance_system.ino` — Main sketch & loop
- `config.h` — Hardware pinout & timing constants
- `secrets.example.h` — Template for WiFi & API credentials (copy to `secrets.h`)
- `wifi.h` — WiFi connection & NVS flash config storage
- `lcd.h` — 16x2 I2C LCD, LEDs & Buzzer helpers
- `fingerprint.h` — R307/AS608 sensor initialization & 2-step enrollment
- `api.h` — HTTP REST communication, 2-button mode (`CHECK_IN` / `CHECK_OUT`), heartbeat & OTA updates

## Quick Setup
1. Copy `secrets.example.h` to `secrets.h`.
2. Edit `secrets.h` with your `WIFI_NAME`, `WIFI_PASSWORD`, `API_BASE_URL` (your Render HTTPS URL or local IP), `DEVICE_ID`, and `DEVICE_SECRET`.
3. Install Arduino libraries:
   - `Adafruit Fingerprint Sensor Library`
   - `LiquidCrystal_I2C`
   - `ArduinoJson`
4. Select **ESP32 Dev Module** and upload `attendance_system.ino`.

## Troubleshooting
- **HTTP Error -1:** Check WiFi is 2.4GHz and `API_BASE_URL` has no trailing slash.
- **Sensor Error:** Swap GPIO 16 & GPIO 17 wires if R307 TX/RX are reversed.
