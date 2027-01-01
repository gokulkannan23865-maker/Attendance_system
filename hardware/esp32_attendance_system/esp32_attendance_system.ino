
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

#include <Adafruit_Fingerprint.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <LiquidCrystal_I2C.h>
#include <Preferences.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <Wire.h>

// ==============================================================================
// 1. PIN CONFIGURATIONS
// ==============================================================================
#define PIN_GREEN_LED 18 // GPIO 18 -> Green LED (via 220Ω resistor)
#define PIN_RED_LED 19   // GPIO 19 -> Red LED (via 220Ω resistor)
#define PIN_BUZZER 5     // GPIO 5  -> Active Buzzer (+)
#define PIN_BTN_ENTER 14 // GPIO 14 -> Button 1: ENTER / Check-In (to GND)
#define PIN_BTN_LEAVE 27 // GPIO 27 -> Button 2: LEAVING / Check-Out (to GND)

// Optical Fingerprint Sensor UART2 Pins
#define FINGERPRINT_RX 16 // ESP32 RX2 (connect to Sensor TX - Yellow/White)
#define FINGERPRINT_TX 17 // ESP32 TX2 (connect to Sensor RX - Green)

// I2C Pins for LCD
#define I2C_SDA 21        // ESP32 SDA
#define I2C_SCL 22        // ESP32 SCL
#define LCD_I2C_ADDR 0x27 // Change to 0x3F if 0x27 does not respond

// ==============================================================================
// 2. NETWORK & BACKEND CONFIGURATION (Can be updated remotely from Website!)
// ==============================================================================
const char *DEFAULT_WIFI_SSID = "Gokul";
const char *DEFAULT_WIFI_PASSWORD = "123456789";
const char *DEFAULT_BACKEND_URL = "https://attendance-api-ievc.onrender.com";

// Hardware Security API Key (Must match HARDWARE_API_KEY in backend .env)
const char *DEVICE_API_KEY = "esp32_biometric_device_secret_2026";
const char *DEVICE_ID = "ESP32-JUICYHUT-01";

// Firmware Version
const char *FIRMWARE_VER = "2.1.0-PROD";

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
const unsigned long PING_INTERVAL = 15000; // Poll backend every 15 seconds
const unsigned long RETRY_INTERVAL_MS =
    5000; // Retry in 5 seconds if backend unreachable
const uint16_t HTTP_TIMEOUT_MS = 10000; // 10 second HTTP timeout
unsigned long currentPollInterval = PING_INTERVAL;
bool wifiWasConnected = false;
unsigned long lastWifiRetryMs = 0;
bool sensorOnline = false;
String currentMode =
    "CHECK_IN"; // "CHECK_IN" (Button 1) or "CHECK_OUT" (Button 2)

// Function Declarations
void loadNetworkConfig();
void initHardware();
void checkButtons();
void showReadyScreen();
void connectWiFi();
void checkWiFiConnection();
void sendHeartbeat();
void handleAttendancePunch(uint16_t fingerprintId);
void handleEnrollmentMode(uint16_t targetSlot, const char *empId,
                          const char *empName);
uint8_t enrollFingerprint(uint16_t id);
void displayMessage(const char *line1, const char *line2, uint16_t delayMs = 0);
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
    Serial.println(
        "[Sensor] R307 / AS608 Fingerprint Sensor Detected Successfully!");
    displayMessage("Biometric Sensor", "Ready & Online", 1500);
  } else {
    sensorOnline = false;
    Serial.println(
        "[Sensor ERROR] Fingerprint sensor NOT detected! Check wiring.");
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
  if (WiFi.status() == WL_CONNECTED &&
      (lastPingTime == 0 || millis() - lastPingTime >= currentPollInterval)) {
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
    Serial.printf("[Scan] Fingerprint Matched! ID #%d (Confidence: %d)\n",
                  finger.fingerID, finger.confidence);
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
// HTTPS / HTTP REQUEST HELPERS (10s TIMEOUT + RETRY)
// ==============================================================================
bool beginHttpRequest(HTTPClient &http, WiFiClientSecure &secureClient,
                      WiFiClient &plainClient, const String &url) {
  http.setTimeout(HTTP_TIMEOUT_MS);
  if (url.startsWith("https://")) {
    secureClient.setInsecure(); // Allow Render TLS without bundled root CA
    return http.begin(secureClient, url);
  }
  return http.begin(plainClient, url);
}

int postJsonWithRetry(const String &endpoint, const String &body,
                      String &responseOut, uint8_t maxAttempts = 2) {
  responseOut = "";
  for (uint8_t attempt = 1; attempt <= maxAttempts; attempt++) {
    // Allocate TLS client on heap to prevent loopTask stack overflow
    // (InstrFetchProhibited)
    WiFiClientSecure *secureClient = nullptr;
    WiFiClient *plainClient = nullptr;
    int httpCode = -1;

    {
      // HTTPClient MUST be inside this inner scope so ~HTTPClient() runs BEFORE delete secureClient
      HTTPClient http;
      bool begun = false;

      Serial.println("Sending request...");
      http.setTimeout(HTTP_TIMEOUT_MS);
      http.setReuse(false);

      if (endpoint.startsWith("https://")) {
        secureClient = new WiFiClientSecure();
        if (secureClient != nullptr) {
          secureClient->setInsecure(); // Allow Render TLS without bundled root CA
          begun = http.begin(*secureClient, endpoint);
        }
      } else {
        plainClient = new WiFiClient();
        if (plainClient != nullptr) {
          begun = http.begin(*plainClient, endpoint);
        }
      }

      if (begun) {
        http.addHeader("Content-Type", "application/json");
        http.addHeader("x-api-key", DEVICE_API_KEY);
        http.addHeader("x-device-id", DEVICE_ID);

        httpCode = http.POST(body);
        Serial.printf("HTTP Status: %d\n", httpCode);

        if (httpCode > 0) {
          responseOut = http.getString();
          Serial.print("Response: ");
          Serial.println(responseOut);
        } else {
          Serial.println("Backend unreachable.");
        }
        http.end();
      } else {
        Serial.println("HTTP Status: -1");
        Serial.println("Backend unreachable.");
        http.end();
      }
    } // <--- ~HTTPClient() runs safely here while secureClient/plainClient are still valid!

    if (secureClient != nullptr) {
      secureClient->stop();
      delete secureClient;
      secureClient = nullptr;
    }
    if (plainClient != nullptr) {
      plainClient->stop();
      delete plainClient;
      plainClient = nullptr;
    }

    if (httpCode > 0) {
      return httpCode;
    }

    if (attempt < maxAttempts) {
      delay(250);
    }
  }
  return -1;
}

// ==============================================================================
// ATTENDANCE PUNCH HANDLER
// ==============================================================================
void handleAttendancePunch(uint16_t fingerprintId) {
  if (WiFi.status() != WL_CONNECTED) {
    displayMessage("WiFi Offline!", "Cannot Submit", 2000);
    soundBuzzer(3, 100);
    showReadyScreen();
    return;
  }

  displayMessage("Verifying...", "Sending Record");

  String endpoint = backendBaseUrl + "/api/attendance/biometric";

  DynamicJsonDocument doc(256);
  doc["fingerprint_id"] = fingerprintId;
  doc["mode"] = currentMode;
  String requestBody;
  serializeJson(doc, requestBody);

  String response = "";
  int httpCode = postJsonWithRetry(endpoint, requestBody, response, 2);

  if (httpCode == 200 || httpCode == 201) {
    // Immediate Green LED + 1 crisp beep!
    setLed(true, false);
    soundBuzzer(1, 120);

    Serial.println("[JSON] Parsing attendance response...");
    DynamicJsonDocument resDoc(1024);
    DeserializationError error = deserializeJson(resDoc, response);

    if (error) {
      Serial.printf("[JSON] Parse error: %s\n", error.c_str());
      displayMessage("Verified", "Saved to Cloud", 700);
    } else if (!resDoc.is<JsonObject>()) {
      Serial.println("[JSON] Root is not a JSON object.");
      displayMessage("Verified", "Saved to Cloud", 700);
    } else if (resDoc.containsKey("success") && !resDoc["success"].isNull() &&
               resDoc["success"].as<bool>()) {
      const char *empName = "Employee";
      if (resDoc.containsKey("employee") && !resDoc["employee"].isNull() &&
          resDoc["employee"].is<JsonObject>()) {
        JsonObject empObj = resDoc["employee"].as<JsonObject>();
        if (empObj.containsKey("name") && !empObj["name"].isNull()) {
          const char *rawName = empObj["name"].as<const char *>();
          if (rawName != nullptr && strlen(rawName) > 0) {
            empName = rawName;
          }
        }
      }

      const char *action = "CHECK_IN";
      if (resDoc.containsKey("action") && !resDoc["action"].isNull()) {
        const char *rawAction = resDoc["action"].as<const char *>();
        if (rawAction != nullptr && strlen(rawAction) > 0) {
          action = rawAction;
        }
      }

      const char *timeStr = "";
      if (resDoc.containsKey("time") && !resDoc["time"].isNull()) {
        const char *rawTime = resDoc["time"].as<const char *>();
        if (rawTime != nullptr) {
          timeStr = rawTime;
        }
      }

      bool isLate = false;
      if (resDoc.containsKey("attendance") && !resDoc["attendance"].isNull() &&
          resDoc["attendance"].is<JsonObject>()) {
        JsonObject attObj = resDoc["attendance"].as<JsonObject>();
        if (attObj.containsKey("is_late") && !attObj["is_late"].isNull()) {
          isLate = attObj["is_late"].as<bool>();
        }
      }

      char line1[17];
      char line2[17];
      snprintf(line1, sizeof(line1), "%s", empName);

      if (strcmp(action, "CHECK_IN") == 0) {
        snprintf(line2, sizeof(line2), "IN: %s %s", timeStr,
                 isLate ? "LATE" : "OK");
      } else {
        float hours = 0.0f;
        if (resDoc.containsKey("working_hours") &&
            !resDoc["working_hours"].isNull()) {
          hours = resDoc["working_hours"].as<float>();
        }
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
    displayMessage(httpCode == 400 ? "Action Blocked!" : "Access Denied",
                   "Check Mode/Staff", 900);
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
  if (WiFi.status() != WL_CONNECTED)
    return;

  String endpoint = backendBaseUrl + "/api/hardware/ping";

  StaticJsonDocument<256> doc;
  doc["device_id"] = DEVICE_ID;
  doc["ip"] = WiFi.localIP().toString();
  doc["rssi"] = WiFi.RSSI();
  doc["sensor_ok"] = sensorOnline;
  doc["free_heap"] = ESP.getFreeHeap();
  doc["version"] = FIRMWARE_VER;

  String body;
  serializeJson(doc, body);

  String res = "";
  int httpCode = postJsonWithRetry(endpoint, body, res, 2);

  if (httpCode == 200) {
    currentPollInterval = PING_INTERVAL;
    Serial.println("Polling successful.");

    if (res.length() == 0) {
      Serial.println("[JSON] Empty response body.");
      return;
    }

    Serial.println("[JSON] Parsing heartbeat response...");
    DynamicJsonDocument resDoc(1024);
    DeserializationError err = deserializeJson(resDoc, res);

    if (err) {
      Serial.printf("[JSON] Parse error: %s\n", err.c_str());
      return;
    }
    Serial.println("[JSON] Deserialization OK.");

    if (!resDoc.is<JsonObject>()) {
      Serial.println("[JSON] Root is not a JSON object.");
      return;
    }

    bool apiSuccess = false;
    if (resDoc.containsKey("success") && !resDoc["success"].isNull()) {
      apiSuccess = resDoc["success"].as<bool>();
    }
    Serial.printf("[JSON] success = %s\n", apiSuccess ? "true" : "false");

    // Check if the backend pushed updated WiFi / Server IP from Website
    // Settings
    Serial.println("[JSON] Checking configUpdate...");
    if (resDoc.containsKey("configUpdate") &&
        !resDoc["configUpdate"].isNull() &&
        resDoc["configUpdate"].is<JsonObject>()) {
      JsonObject cfg = resDoc["configUpdate"].as<JsonObject>();
      const char *newSsid =
          (cfg.containsKey("wifi_ssid") && !cfg["wifi_ssid"].isNull())
              ? cfg["wifi_ssid"].as<const char *>()
              : nullptr;
      const char *newPass =
          (cfg.containsKey("wifi_password") && !cfg["wifi_password"].isNull())
              ? cfg["wifi_password"].as<const char *>()
              : "";
      const char *newServer =
          (cfg.containsKey("server_url") && !cfg["server_url"].isNull())
              ? cfg["server_url"].as<const char *>()
              : nullptr;

      if (newSsid != nullptr && strlen(newSsid) > 0 && newServer != nullptr &&
          strlen(newServer) > 0) {
        Serial.println(
            "[OTA Config] Received new WiFi & Server IP from Website!");
        preferences.begin("biosmart", false);
        preferences.putString("ssid", newSsid);
        preferences.putString("pass", newPass != nullptr ? newPass : "");
        preferences.putString("url", newServer);
        preferences.end();

        displayMessage("Config Updated!", "Rebooting ESP32", 2000);
        soundBuzzer(2, 100);
        ESP.restart();
      } else {
        Serial.println("[JSON] configUpdate missing wifi_ssid or server_url.");
      }
    } else {
      Serial.println("[JSON] No configUpdate.");
    }

    // Check if the backend has sent a pending enrollment command
    Serial.println("[JSON] Checking pendingEnrollment...");
    if (resDoc.containsKey("pendingEnrollment") &&
        !resDoc["pendingEnrollment"].isNull() &&
        resDoc["pendingEnrollment"].is<JsonObject>()) {
      JsonObject enrollObj = resDoc["pendingEnrollment"].as<JsonObject>();
      uint16_t targetSlot = 0;
      if (enrollObj.containsKey("fingerprintId") &&
          !enrollObj["fingerprintId"].isNull()) {
        targetSlot = enrollObj["fingerprintId"].as<uint16_t>();
      }

      const char *empName = "New Employee";
      if (enrollObj.containsKey("employeeName") &&
          !enrollObj["employeeName"].isNull()) {
        const char *rawName = enrollObj["employeeName"].as<const char *>();
        if (rawName != nullptr && strlen(rawName) > 0) {
          empName = rawName;
        }
      }

      const char *empId = "";
      if (enrollObj.containsKey("employeeId") &&
          !enrollObj["employeeId"].isNull()) {
        const char *rawId = enrollObj["employeeId"].as<const char *>();
        if (rawId != nullptr) {
          empId = rawId;
        }
      }

      Serial.printf("[JSON] pendingEnrollment found -> Slot: %u, Name: %s\n",
                    targetSlot, empName);
      if (targetSlot > 0) {
        Serial.printf("[Enrollment Triggered] Slot: %d, Name: %s\n", targetSlot,
                      empName);
        handleEnrollmentMode(targetSlot, empId, empName);
      } else {
        Serial.println(
            "[JSON] Ignoring pendingEnrollment with invalid slot 0.");
      }
    } else {
      Serial.println("No pending enrollment.");
    }
  } else if (httpCode <= 0) {
    currentPollInterval = RETRY_INTERVAL_MS;
    Serial.println("Retrying in 5 seconds.");
  }
}

// ==============================================================================
// FINGERPRINT ENROLLMENT MODE
// ==============================================================================
void handleEnrollmentMode(uint16_t targetSlot, const char *empId,
                          const char *empName) {
  const char *safeEmpName =
      (empName != nullptr && strlen(empName) > 0) ? empName : "New Employee";
  const char *safeEmpId = (empId != nullptr) ? empId : "";

  displayMessage("ENROLL MODE", safeEmpName, 1500);
  soundBuzzer(2, 80);

  uint8_t result = enrollFingerprint(targetSlot);

  String endpoint = backendBaseUrl + "/api/hardware/enroll/complete";

  DynamicJsonDocument doc(256);
  doc["employee_id"] = safeEmpId;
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
  String res = "";
  postJsonWithRetry(endpoint, body, res, 2);

  showReadyScreen();
}

uint8_t enrollFingerprint(uint16_t id) {
  int p = -1;
  displayMessage("Place Finger...", "Step 1 of 2");

  // Wait for valid finger placement
  unsigned long timeout = millis() + 20000;
  while (p != FINGERPRINT_OK) {
    p = finger.getImage();
    if (millis() > timeout)
      return FINGERPRINT_TIMEOUT;
    delay(50);
  }

  p = finger.image2Tz(1);
  if (p != FINGERPRINT_OK)
    return p;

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
    if (millis() > timeout)
      return FINGERPRINT_TIMEOUT;
    delay(50);
  }

  p = finger.image2Tz(2);
  if (p != FINGERPRINT_OK)
    return p;

  // Create model from both samples
  displayMessage("Creating Model", "Processing...");
  p = finger.createModel();
  if (p != FINGERPRINT_OK)
    return p;

  // Store in sensor flash memory
  p = finger.storeModel(id);
  return p;
}

// ==============================================================================
// HARDWARE INITIALIZATION & UTILITIES
// ==============================================================================
void loadNetworkConfig() {
  preferences.begin("biosmart", false);
  wifiSSID = preferences.getString("ssid", DEFAULT_WIFI_SSID);
  wifiPassword = preferences.getString("pass", DEFAULT_WIFI_PASSWORD);
  backendBaseUrl = preferences.getString("url", DEFAULT_BACKEND_URL);

  // Auto-migrate stale local development URLs saved in NVS to production Render
  // URL
  if (backendBaseUrl.length() == 0 || backendBaseUrl.indexOf("172.23.") >= 0 ||
      backendBaseUrl.indexOf("localhost") >= 0 ||
      backendBaseUrl.indexOf("127.0.0.1") >= 0 ||
      backendBaseUrl.indexOf(":5000") >= 0) {
    backendBaseUrl = DEFAULT_BACKEND_URL;
    preferences.putString("url", backendBaseUrl);
  }
  preferences.end();
  Serial.printf("[Config] SSID: %s | Server: %s\n", wifiSSID.c_str(),
                backendBaseUrl.c_str());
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
      while (digitalRead(PIN_BTN_ENTER) == LOW)
        delay(10);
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
      while (digitalRead(PIN_BTN_LEAVE) == LOW)
        delay(10);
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
    wifiWasConnected = true;
    Serial.println();
    Serial.println("========================");
    Serial.println("WiFi Connected");
    Serial.printf("IP: %s\n", WiFi.localIP().toString().c_str());
    Serial.printf("Backend: %s\n", backendBaseUrl.c_str());
    Serial.printf("Device ID: %s\n", DEVICE_ID);
    Serial.println("Polling...");
    Serial.println("========================");
    displayMessage("WiFi Connected!", WiFi.localIP().toString().c_str(), 1500);
  } else {
    wifiWasConnected = false;
    Serial.println("\n[WiFi] Connection Failed! Will retry in background.");
    displayMessage("WiFi Failed!", "Retrying...", 1500);
  }
}

void checkWiFiConnection() {
  if (WiFi.status() == WL_CONNECTED) {
    if (!wifiWasConnected) {
      wifiWasConnected = true;
      Serial.println("WiFi Reconnected");
      Serial.println("========================");
      Serial.println("WiFi Connected");
      Serial.printf("IP: %s\n", WiFi.localIP().toString().c_str());
      Serial.printf("Backend: %s\n", backendBaseUrl.c_str());
      Serial.printf("Device ID: %s\n", DEVICE_ID);
      Serial.println("Polling...");
      Serial.println("========================");
      lastPingTime = 0; // Resume polling immediately
    }
    return;
  }

  if (wifiWasConnected) {
    wifiWasConnected = false;
    Serial.println("[WiFi] Lost connection...");
  }

  if (millis() - lastWifiRetryMs >= RETRY_INTERVAL_MS) {
    lastWifiRetryMs = millis();
    Serial.println("Reconnecting...");
    WiFi.disconnect(false, false);
    WiFi.begin(wifiSSID.c_str(), wifiPassword.c_str());
  }
}

void displayMessage(const char *line1, const char *line2, uint16_t delayMs) {
  lcd.clear();
  lcd.setCursor(0, 0);
  if (line1 != nullptr) {
    lcd.print(line1);
  }
  if (line2 != nullptr && strlen(line2) > 0) {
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
