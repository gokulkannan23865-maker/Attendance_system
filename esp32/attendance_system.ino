/**********************************************************************************
 * SMART BIOMETRIC ATTENDANCE & PAYROLL MANAGEMENT SYSTEM
 * Modular Production ESP32 Firmware (v2.1 - HTTPS Render Ready)
 *
 * Setup:
 *   1. Copy secrets.example.h -> secrets.h
 *   2. Fill WIFI_NAME, WIFI_PASSWORD, DEVICE_ID, DEVICE_SECRET
 *   3. Flash to ESP32 DevKit V1 via Arduino IDE
 **********************************************************************************/

#include "api.h"
#include "config.h"
#include "fingerprint.h"
#include "lcd.h"
#include "secrets.h"
#include "wifi.h"

// Global hardware instances
LiquidCrystal_I2C lcd(LCD_I2C_ADDR, 16, 2);
HardwareSerial mySerial(2);
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&mySerial);
Preferences preferences;

String wifiSSID;
String wifiPassword;
String apiBaseUrl;
String currentMode = "CHECK_IN"; // Button 1 = CHECK_IN, Button 2 = CHECK_OUT

bool wifiWasConnected = false;
unsigned long lastWifiRetryMs = 0;
unsigned long lastPingTime = 0;
unsigned long currentPollInterval = PING_INTERVAL_MS;
bool sensorOnline = false;

void checkButtons() {
  if (digitalRead(PIN_BTN_ENTER) == LOW) {
    delay(40);
    if (digitalRead(PIN_BTN_ENTER) == LOW) {
      currentMode = "CHECK_IN";
      Serial.println("[Button 1] Mode: ENTER (CHECK_IN)");
      setLed(true, false);
      soundBuzzer(1, 80);
      setLed(false, false);
      showReadyScreen();
      while (digitalRead(PIN_BTN_ENTER) == LOW)
        delay(10);
    }
  }

  if (digitalRead(PIN_BTN_LEAVE) == LOW) {
    delay(40);
    if (digitalRead(PIN_BTN_LEAVE) == LOW) {
      currentMode = "CHECK_OUT";
      Serial.println("[Button 2] Mode: LEAVING (CHECK_OUT)");
      setLed(false, true);
      soundBuzzer(2, 80);
      setLed(false, false);
      showReadyScreen();
      while (digitalRead(PIN_BTN_LEAVE) == LOW)
        delay(10);
    }
  }
}

void setup() {
  Serial.begin(115200);
  delay(400);
  Serial.println("\n=== Juicy Hut Biometric Attendance (Production v2.1) ===");

  loadNetworkConfig();
  initDisplayAndIndicators();
  connectWiFi();
  initFingerprintSensor();
  showReadyScreen();

  // Trigger first heartbeat poll immediately
  lastPingTime = 0;
  currentPollInterval = 0;
}

void loop() {
  checkWiFiConnection();
  checkButtons();

  if (WiFi.status() == WL_CONNECTED &&
      (millis() - lastPingTime >= currentPollInterval)) {
    lastPingTime = millis();
    sendHeartbeat();
  }

  if (!sensorOnline) {
    if (finger.verifyPassword()) {
      sensorOnline = true;
      displayMessage("Sensor Online", "Ready", 700);
      showReadyScreen();
    }
    delay(300);
    return;
  }

  uint8_t p = finger.getImage();
  if (p == FINGERPRINT_NOFINGER) {
    delay(IDLE_SCAN_DELAY_MS);
    return;
  }
  if (p != FINGERPRINT_OK)
    return;

  p = finger.image2Tz();
  if (p != FINGERPRINT_OK) {
    setLed(false, true);
    soundBuzzer(2, 80);
    displayMessage("Scan Failed", "Try Again Clean", 700);
    setLed(false, false);
    showReadyScreen();
    return;
  }

  p = finger.fingerFastSearch();
  if (p == FINGERPRINT_OK) {
    Serial.printf("[Scan] Matched ID #%d (Confidence: %d)\n", finger.fingerID,
                  finger.confidence);
    handleAttendancePunch(finger.fingerID);
  } else if (p == FINGERPRINT_NOTFOUND) {
    Serial.println("[Scan] Unknown Finger");
    setLed(false, true);
    soundBuzzer(3, 90);
    displayMessage("Access Denied!", "Unknown Finger", 800);
    setLed(false, false);
    showReadyScreen();
  } else {
    setLed(false, true);
    soundBuzzer(2, 80);
    displayMessage("Sensor Error", "Retry Scan", 700);
    setLed(false, false);
    showReadyScreen();
  }

  while (finger.getImage() != FINGERPRINT_NOFINGER) {
    delay(20);
  }
  delay(100);
}
