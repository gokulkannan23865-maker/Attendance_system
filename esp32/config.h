#ifndef CONFIG_H
#define CONFIG_H

// ==============================================================================
// PRODUCTION BACKEND URL (Single Source of Truth)
// ==============================================================================
static const char *DEFAULT_BACKEND_URL =
    "https://attendance-api-ievc.onrender.com";

// ==============================================================================
// HARDWARE PIN DEFINITIONS (ESP32 DevKit V1)
// ==============================================================================
#define PIN_GREEN_LED 18 // GPIO 18 -> Green LED (via 220Ω resistor)
#define PIN_RED_LED 19   // GPIO 19 -> Red LED (via 220Ω resistor)
#define PIN_BUZZER 5     // GPIO 5  -> Active Buzzer (+)
#define PIN_BTN_ENTER 14 // GPIO 14 -> Button 1: ENTER / Check-In (to GND)
#define PIN_BTN_LEAVE 27 // GPIO 27 -> Button 2: LEAVING / Check-Out (to GND)

// R307 / AS608 Optical Fingerprint Sensor (UART2)
#define FINGERPRINT_RX 16 // ESP32 RX2 <- Sensor TXD (Yellow/White)
#define FINGERPRINT_TX 17 // ESP32 TX2 -> Sensor RXD (Green)
#define FINGERPRINT_BAUD 57600

// 16x2 I2C LCD Display
#define I2C_SDA 21
#define I2C_SCL 22
#define LCD_I2C_ADDR 0x27 // Change to 0x3F if your LCD uses 0x3F

// Timing & Intervals
#define PING_INTERVAL_MS 15000 // Heartbeat / Poll every 15 seconds
#define RETRY_INTERVAL_MS 5000 // Retry after 5 seconds when backend unreachable
#define HTTP_TIMEOUT_MS 10000  // 10-second HTTP timeout protection
#define IDLE_SCAN_DELAY_MS 15  // Fast 15ms fingerprint polling
#define FIRMWARE_VERSION "2.1.0-PROD"

#endif
