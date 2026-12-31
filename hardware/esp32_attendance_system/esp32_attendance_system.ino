


/**********************************************************************************
 * SMART BIOMETRIC ATTENDANCE & PAYROLL MANAGEMENT SYSTEM
 * Production-Ready ESP32 Firmware
 * 
 * Target Hardware:
 *   - ESP32 DevKit V1 (30-pin / 38-pin)
 *   - R307 / AS608 Optical Fingerprint Sensor (UART2)
 *   - 16x2 LCD with I2C Backpack (PCF8574 @ 0x27 or 0x3F)
 *   - Green Status LED
 *   - Red Status LED
 *   - Active Buzzer (5V / 3.3V)
 * 
 * Features:
 *   - Automatic WiFi connection with watchdog & reconnect
 *   - Periodic device health heartbeat to backend
 *   - Realtime Biometric Punch Submission via REST API
 *   - Over-the-air Enrollment trigger (remote enroll from Web UI)
 *   - LCD Status Display with animations
 *   - Audio-visual feedback (LEDs + Buzzer tones)
 *   - Robust JSON parsing and error handling
 **********************************************************************************/

#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Adafruit_Fingerprint.h>
#include <ArduinoJson.h>
#include <Preferences.h>

// ==============================================================================
// 1. PIN CONFIGURATIONS
// ==============================================================================
#define PIN_GREEN_LED   18    // GPIO 18 -> Green LED (via 220Ω resistor)
#define PIN_RED_LED     19    // GPIO 19 -> Red LED (via 220Ω resistor)
#define PIN_BUZZER      5     // GPIO 5  -> Active Buzzer (+)
#define PIN_BTN_ENTER   14    // GPIO 14 -> Button 1: ENTER / Check-In (to GND)
#define PIN_BTN_LEAVE   27    // GPIO 27 -> Button 2: LEAVING / Check-Out (to GND)

// Optical Fingerprint Sensor UART2 Pins
#define FINGERPRINT_RX  16    // ESP32 RX2 (connect to Sensor TX - Yellow/White)
#define FINGERPRINT_TX  17    // ESP32 TX2 (connect to Sensor RX - Green)

// I2C Pins for LCD
#define I2C_SDA         21    // ESP32 SDA
#define I2C_SCL         22    // ESP32 SCL
#define LCD_I2C_ADDR    0x27  // Change to 0x3F if 0x27 does not respond

// ==============================================================================
// 2. NETWORK & BACKEND CONFIGURATION (Can be updated remotely from Website!)
// ==============================================================================
const char* DEFAULT_WIFI_SSID     = "Gokul";
const char* DEFAULT_WIFI_PASSWORD = "123456789";
const char* DEFAULT_BACKEND_URL   = "http://172.23.126.175:5000";

// Hardware Security API Key (Must match HARDWARE_API_KEY in backend .env)
const char* DEVICE_API_KEY   = "esp32_biometric_device_secret_2026";

// Firmware Version
const char* FIRMWARE_VER     = "1.1.0-OTA";

// Dynamic runtime credentials loaded from ESP32 NVS Flash
Preferences preferences;
String wifiSSID;
String wifiPassword;
String backendBaseUrl;

// ==============================================================================
// 3. OBJECT INITIALIZATIONS
// ==============================================================================
LiquidCrystal_I2C lcd(LCD_I2C_ADDR, 16, 2);
HardwareSerial mySerial(2); // UART2
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&mySerial);

// State tracking variables
unsigned long lastPingTime = 0;
const unsigned long PING_INTERVAL = 25000; // Ping backend every 25 seconds
bool sensorOnline = false;
String currentMode = "CHECK_IN"; // "CHECK_IN" (Button 1) or "CHECK_OUT" (Button 2)

// Function Declarations
void loadNetworkConfig();
void initHardware();
void checkButtons();
void showReadyScreen();
void connectWiFi();
void checkWiFiConnection();
void sendHeartbeat();
void handleAttendancePunch(uint16_t fingerprintId);
void handleEnrollmentMode(uint16_t targetSlot, const char* empId, const char* empName);
uint8_t enrollFingerprint(uint16_t id);
void displayMessage(const char* line1, const char* line2, uint16_t delayMs = 0);
void soundBuzzer(uint8_t beeps, uint16_t durationMs = 100);
void setLed(bool greenState, bool redState);

// ==============================================================================
// SETUP
// ==============================================================================
void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n\n================================================");
  Serial.println("  Smart Biometric Attendance & Payroll System   ");
  Serial.println("               ESP32 Firmware v1.1              ");
  Serial.println("================================================");

  loadNetworkConfig();
  initHardware();
  connectWiFi();

  // Initialize Fingerprint Sensor
  mySerial.begin(57600, SERIAL_8N1, FINGERPRINT_RX, FINGERPRINT_TX);
  delay(100);
  if (finger.verifyPassword()) {
    sensorOnline = true;
    Serial.println("[Sensor] R307 / AS608 Fingerprint Sensor Detected Successfully!");
    displayMessage("Biometric Sensor", "Ready & Online", 1500);
  } else {
    sensorOnline = false;
    Serial.println("[Sensor ERROR] Fingerprint sensor NOT detected! Check wiring.");
    displayMessage("Sensor Error!", "Check Wiring", 2000);
  }

  showReadyScreen();
}

// ==============================================================================
// MAIN LOOP
// ==============================================================================
void loop() {
  checkWiFiConnection();
  checkButtons();

  // Periodic heartbeat / check for remote enrollment command
  if (millis() - lastPingTime > PING_INTERVAL) {
    lastPingTime = millis();
    sendHeartbeat();
  }

  // If sensor is not found, periodically re-check
  if (!sensorOnline) {
    if (finger.verifyPassword()) {
      sensorOnline = true;
      Serial.println("[Sensor] Sensor reconnected!");
      displayMessage("Sensor Online", "Ready", 700);
      showReadyScreen();
    }
    delay(500);
    return;
  }

  // Scan for finger placement
  uint8_t p = finger.getImage();
  if (p == FINGERPRINT_NOFINGER) {
    // No finger on sensor, keep idle (fast polling)
    delay(15);
    return;
  }

  if (p != FINGERPRINT_OK) {
    Serial.println("[Scan] Error capturing image.");
    return;
  }

  // Image captured, convert to feature template immediately
  p = finger.image2Tz();
  if (p != FINGERPRINT_OK) {
    Serial.println("[Scan] Image too messy or unclear.");
    setLed(false, true);
    soundBuzzer(2, 80);
    displayMessage("Scan Failed", "Try Again Clean", 700);
    setLed(false, false);
    showReadyScreen();
    return;
  }

  // Search database for matching fingerprint
  p = finger.fingerFastSearch();
  if (p == FINGERPRINT_OK) {
    Serial.printf("[Scan] Fingerprint Matched! ID #%d (Confidence: %d)\n", finger.fingerID, finger.confidence);
    handleAttendancePunch(finger.fingerID);
  } else if (p == FINGERPRINT_NOTFOUND) {
    Serial.println("[Scan] Fingerprint not recognized!");
    setLed(false, true); // Red LED ON immediately
    soundBuzzer(3, 90);
    displayMessage("Access Denied!", "Unknown Finger", 800);
    setLed(false, false);
    showReadyScreen();
  } else {
    Serial.println("[Scan] Sensor communication error.");
    setLed(false, true);
    soundBuzzer(2, 80);
    displayMessage("Sensor Error", "Retry Scan", 700);
    setLed(false, false);
    showReadyScreen();
  }

  // Wait until finger is removed to prevent repeat rapid scans
  while (finger.getImage() != FINGERPRINT_NOFINGER) {
    delay(20);
  }
  delay(100);
}

// ==============================================================================
// ATTENDANCE PUNCH HANDLER
// ==============================================================================
void handleAttendancePunch(uint16_t fingerprintId) {
  if (WiFi.status() != WL_CONNECTED) {
    displayMessage("WiFi Offline!", "Cannot Submit", 2000);
    soundBuzzer(3, 100);
    displayMessage("Place Finger...", "Apex Solutions");
    return;
  }

  displayMessage("Verifying...", "Sending Record");

  HTTPClient http;
  String endpoint = backendBaseUrl + "/api/attendance/biometric";
  http.begin(endpoint);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", DEVICE_API_KEY);
  http.setTimeout(4000);

  StaticJsonDocument<192> doc;
  doc["fingerprint_id"] = fingerprintId;
  doc["mode"] = currentMode;
  String requestBody;
  serializeJson(doc, requestBody);

  int httpCode = http.POST(requestBody);
  String response = http.getString();
  http.end();

  Serial.printf("[HTTP] POST %s (Mode: %s) -> Code %d\n", endpoint.c_str(), currentMode.c_str(), httpCode);
  Serial.println("[HTTP Response] " + response);

  if (httpCode == 200 || httpCode == 201) {
    // Immediate Green LED + 1 crisp beep!
    setLed(true, false);
    soundBuzzer(1, 120);

    StaticJsonDocument<512> resDoc;
    DeserializationError error = deserializeJson(resDoc, response);

    if (!error && resDoc["success"]) {
      const char* empName = resDoc["employee"]["name"] | "Employee";
      const char* action  = resDoc["action"] | "CHECK_IN";
      const char* timeStr = resDoc["time"] | "";
      bool isLate         = resDoc["attendance"]["is_late"] | false;

      char line1[17];
      char line2[17];
      snprintf(line1, sizeof(line1), "%s", empName);

      if (strcmp(action, "CHECK_IN") == 0) {
        snprintf(line2, sizeof(line2), "IN: %s %s", timeStr, isLate ? "LATE" : "OK");
      } else {
        float hours = resDoc["working_hours"] | 0.0;
        snprintf(line2, sizeof(line2), "OUT: %s (%.1fh)", timeStr, hours);
      }

      displayMessage(line1, line2, 900);
    } else {
      displayMessage("Verified", "Saved to Cloud", 700);
    }
    setLed(false, false);
    // Auto-reset back to ENTER mode after Leaving punch
    currentMode = "CHECK_IN";
  } else if (httpCode == 400 || httpCode == 404 || httpCode == 403) {
    setLed(false, true);
    soundBuzzer(httpCode == 400 ? 2 : 3, 90);
    displayMessage(httpCode == 400 ? "Action Blocked!" : "Access Denied", "Check Mode/Staff", 900);
    setLed(false, false);
  } else {
    setLed(false, true);
    soundBuzzer(2, 150);
    char errLine[17];
    snprintf(errLine, sizeof(errLine), "HTTP Error: %d", httpCode);
    displayMessage("Sync Failed!", errLine, 900);
    setLed(false, false);
  }

  showReadyScreen();
}

// ==============================================================================
// HEARTBEAT & REMOTE ENROLLMENT DISCOVERY
// ==============================================================================
void sendHeartbeat() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  String endpoint = backendBaseUrl + "/api/hardware/ping";
  http.begin(endpoint);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", DEVICE_API_KEY);
  http.setTimeout(5000);

  StaticJsonDocument<256> doc;
  doc["ip"]        = WiFi.localIP().toString();
  doc["rssi"]      = WiFi.RSSI();
  doc["sensor_ok"] = sensorOnline;
  doc["free_heap"] = ESP.getFreeHeap();
  doc["version"]   = FIRMWARE_VER;

  String body;
  serializeJson(doc, body);
  int httpCode = http.POST(body);

  if (httpCode == 200) {
    String res = http.getString();
    StaticJsonDocument<512> resDoc;
    DeserializationError err = deserializeJson(resDoc, res);

    // Check if the backend pushed updated WiFi / Server IP from Website Settings
    if (!err && resDoc.containsKey("configUpdate") && !resDoc["configUpdate"].isNull()) {
      const char* newSsid   = resDoc["configUpdate"]["wifi_ssid"] | "";
      const char* newPass   = resDoc["configUpdate"]["wifi_password"] | "";
      const char* newServer = resDoc["configUpdate"]["server_url"] | "";

      if (strlen(newSsid) > 0 && strlen(newServer) > 0) {
        Serial.println("[OTA Config] Received new WiFi & Server IP from Website!");
        preferences.begin("biosmart", false);
        preferences.putString("ssid", newSsid);
        preferences.putString("pass", newPass);
        preferences.putString("url", newServer);
        preferences.end();

        displayMessage("Config Updated!", "Rebooting ESP32", 2000);
        soundBuzzer(2, 100);
        http.end();
        ESP.restart();
      }
    }

    // Check if the backend has sent a pending enrollment command
    if (!err && resDoc.containsKey("pendingEnrollment") && !resDoc["pendingEnrollment"].isNull()) {
      uint16_t targetSlot = resDoc["pendingEnrollment"]["fingerprintId"] | 0;
      const char* empName = resDoc["pendingEnrollment"]["employeeName"] | "New Employee";
      const char* empId   = resDoc["pendingEnrollment"]["employeeId"] | "";

      if (targetSlot > 0) {
        Serial.printf("[Enrollment Triggered] Slot: %d, Name: %s\n", targetSlot, empName);
        handleEnrollmentMode(targetSlot, empId, empName);
      }
    }
  }
  http.end();
}

// ==============================================================================
// FINGERPRINT ENROLLMENT MODE
// ==============================================================================
void handleEnrollmentMode(uint16_t targetSlot, const char* empId, const char* empName) {
  displayMessage("ENROLL MODE", empName, 1500);
  soundBuzzer(2, 80);

  uint8_t result = enrollFingerprint(targetSlot);

  HTTPClient http;
  String endpoint = backendBaseUrl + "/api/hardware/enroll/complete";
  http.begin(endpoint);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", DEVICE_API_KEY);

  StaticJsonDocument<256> doc;
  doc["employee_id"]    = empId;
  doc["fingerprint_id"] = targetSlot;

  if (result == FINGERPRINT_OK) {
    doc["success"] = true;
    doc["message"] = "Fingerprint enrolled and saved successfully!";
    displayMessage("Enroll Success!", "Stored in Slot", 2000);
    setLed(true, false);
    soundBuzzer(2, 120);
    setLed(false, false);
  } else {
    doc["success"] = false;
    doc["message"] = "Enrollment aborted or failed on device.";
    displayMessage("Enroll Failed!", "Try Again Later", 2000);
    setLed(false, true);
    soundBuzzer(3, 100);
    setLed(false, false);
  }

  String body;
  serializeJson(doc, body);
  http.POST(body);
  http.end();

  displayMessage("Place Finger...", "Apex Solutions");
}

uint8_t enrollFingerprint(uint16_t id) {
  int p = -1;
  displayMessage("Place Finger...", "Step 1 of 2");

  // Wait for valid finger placement
  unsigned long timeout = millis() + 20000;
  while (p != FINGERPRINT_OK) {
    p = finger.getImage();
    if (millis() > timeout) return FINGERPRINT_TIMEOUT;
    delay(50);
  }

  p = finger.image2Tz(1);
  if (p != FINGERPRINT_OK) return p;

  soundBuzzer(1, 100);
  displayMessage("Remove Finger", "Wait a moment...");
  delay(1500);

  p = 0;
  while (p != FINGERPRINT_NOFINGER) {
    p = finger.getImage();
    delay(50);
  }

  // Step 2: Place same finger again
  displayMessage("Place Same Finger", "Step 2 of 2");
  p = -1;
  timeout = millis() + 20000;
  while (p != FINGERPRINT_OK) {
    p = finger.getImage();
    if (millis() > timeout) return FINGERPRINT_TIMEOUT;
    delay(50);
  }

  p = finger.image2Tz(2);
  if (p != FINGERPRINT_OK) return p;

  // Create model from both samples
  displayMessage("Creating Model", "Processing...");
  p = finger.createModel();
  if (p != FINGERPRINT_OK) return p;

  // Store in sensor flash memory
  p = finger.storeModel(id);
  return p;
}

// ==============================================================================
// HARDWARE INITIALIZATION & UTILITIES
// ==============================================================================
void loadNetworkConfig() {
  preferences.begin("biosmart", true);
  wifiSSID       = preferences.getString("ssid", DEFAULT_WIFI_SSID);
  wifiPassword   = preferences.getString("pass", DEFAULT_WIFI_PASSWORD);
  backendBaseUrl = preferences.getString("url", DEFAULT_BACKEND_URL);
  preferences.end();
  Serial.printf("[Config] SSID: %s | Server: %s\n", wifiSSID.c_str(), backendBaseUrl.c_str());
}

void initHardware() {
  pinMode(PIN_GREEN_LED, OUTPUT);
  pinMode(PIN_RED_LED, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_BTN_ENTER, INPUT_PULLUP);
  pinMode(PIN_BTN_LEAVE, INPUT_PULLUP);

  setLed(false, false);
  digitalWrite(PIN_BUZZER, LOW);

  // Initialize I2C and LCD
  Wire.begin(I2C_SDA, I2C_SCL);
  lcd.init();
  lcd.backlight();
  lcd.clear();

  displayMessage("Apex Biometrics", "System Booting...", 1000);
}

void showReadyScreen() {
  if (currentMode == "CHECK_IN") {
    displayMessage("Mode: ENTER (IN)", "Place Finger...");
  } else {
    displayMessage("Mode: LEAVE(OUT)", "Place Finger...");
  }
}

void checkButtons() {
  if (digitalRead(PIN_BTN_ENTER) == LOW) {
    delay(40); // debounce
    if (digitalRead(PIN_BTN_ENTER) == LOW) {
      currentMode = "CHECK_IN";
      Serial.println("[Button 1] Mode switched to ENTER (CHECK_IN)");
      setLed(true, false);
      soundBuzzer(1, 80);
      setLed(false, false);
      showReadyScreen();
      while (digitalRead(PIN_BTN_ENTER) == LOW) delay(10);
    }
  }

  if (digitalRead(PIN_BTN_LEAVE) == LOW) {
    delay(40); // debounce
    if (digitalRead(PIN_BTN_LEAVE) == LOW) {
      currentMode = "CHECK_OUT";
      Serial.println("[Button 2] Mode switched to LEAVING (CHECK_OUT)");
      setLed(false, true);
      soundBuzzer(2, 80);
      setLed(false, false);
      showReadyScreen();
      while (digitalRead(PIN_BTN_LEAVE) == LOW) delay(10);
    }
  }
}

void connectWiFi() {
  displayMessage("Connecting WiFi", wifiSSID.c_str());
  Serial.printf("[WiFi] Connecting to %s", wifiSSID.c_str());

  WiFi.mode(WIFI_STA);
  WiFi.begin(wifiSSID.c_str(), wifiPassword.c_str());

  uint8_t attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 25) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WiFi] Connected Successfully!");
    Serial.printf("[WiFi] IP Address: %s\n", WiFi.localIP().toString().c_str());
    displayMessage("WiFi Connected!", WiFi.localIP().toString().c_str(), 1500);
  } else {
    Serial.println("\n[WiFi] Connection Failed! Will retry in background.");
    displayMessage("WiFi Failed!", "Retrying...", 1500);
  }
}

void checkWiFiConnection() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Lost connection! Reconnecting...");
    WiFi.disconnect();
    WiFi.reconnect();
  }
}

void displayMessage(const char* line1, const char* line2, uint16_t delayMs) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(line1);
  if (line2 && strlen(line2) > 0) {
    lcd.setCursor(0, 1);
    lcd.print(line2);
  }
  if (delayMs > 0) {
    delay(delayMs);
  }
}

void soundBuzzer(uint8_t beeps, uint16_t durationMs) {
  for (uint8_t i = 0; i < beeps; i++) {
    digitalWrite(PIN_BUZZER, HIGH);
    delay(durationMs);
    digitalWrite(PIN_BUZZER, LOW);
    if (i < beeps - 1) {
      delay(80);
    }
  }
}

void setLed(bool greenState, bool redState) {
  digitalWrite(PIN_GREEN_LED, greenState ? HIGH : LOW);
  digitalWrite(PIN_RED_LED, redState ? HIGH : LOW);
}
