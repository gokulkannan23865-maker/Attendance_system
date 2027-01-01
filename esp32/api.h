#ifndef API_HELPER_H
#define API_HELPER_H

#include "config.h"
#include "fingerprint.h"
#include "lcd.h"
#include "secrets.h"
#include "wifi.h"
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

extern String currentMode;
extern unsigned long currentPollInterval;

inline void showReadyScreen() {
  if (currentMode == "CHECK_IN") {
    displayMessage("Mode: ENTER (IN)", "Place Finger...");
  } else {
    displayMessage("Mode: LEAVE(OUT)", "Place Finger...");
  }
}

inline int postJsonWithRetry(const String &path, const String &payload,
                             String &responseOut, uint8_t maxAttempts = 2) {
  String endpoint = apiBaseUrl + path;
  int httpCode = -1;
  responseOut = "";

  for (uint8_t attempt = 1; attempt <= maxAttempts; attempt++) {
    // Allocate TLS client on heap to prevent loopTask stack overflow
    // (InstrFetchProhibited)
    WiFiClientSecure *secureClient = nullptr;
    WiFiClient *plainClient = nullptr;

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
          secureClient->setInsecure(); // Render HTTPS compatibility on ESP32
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
        http.addHeader("x-api-key", DEVICE_SECRET);
        httpCode = http.POST(payload);
        if (httpCode > 0) {
          responseOut = http.getString();
        }
        http.end();
      } else {
        httpCode = -1;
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

    Serial.printf("HTTP Status: %d\n", httpCode);
    if (httpCode > 0) {
      Serial.printf("Response: %s\n", responseOut.c_str());
      return httpCode;
    }

    if (attempt < maxAttempts) {
      delay(300);
    }
  }

  return httpCode;
}

inline void handleEnrollmentMode(uint16_t targetSlot, const char *empId,
                                 const char *empName) {
  const char *safeEmpName =
      (empName != nullptr && strlen(empName) > 0) ? empName : "New Employee";
  const char *safeEmpId = (empId != nullptr) ? empId : "";

  displayMessage("ENROLL MODE", safeEmpName, 1200);
  soundBuzzer(2, 80);

  uint8_t result = enrollFingerprintSlot(targetSlot);

  DynamicJsonDocument doc(256);
  doc["employee_id"] = safeEmpId;
  doc["fingerprint_id"] = targetSlot;

  if (result == FINGERPRINT_OK) {
    doc["success"] = true;
    doc["message"] = "Fingerprint enrolled and saved successfully!";
    setLed(true, false);
    soundBuzzer(2, 120);
    displayMessage("Enroll Success!", "Stored in Slot", 1200);
    setLed(false, false);
  } else {
    doc["success"] = false;
    doc["message"] = "Enrollment aborted or failed on device.";
    setLed(false, true);
    soundBuzzer(3, 100);
    displayMessage("Enroll Failed!", "Try Again Later", 1200);
    setLed(false, false);
  }

  String body;
  serializeJson(doc, body);
  String res;
  postJsonWithRetry("/api/hardware/enroll/complete", body, res, 2);

  showReadyScreen();
}

inline void handleAttendancePunch(uint16_t fingerprintId) {
  if (WiFi.status() != WL_CONNECTED) {
    setLed(false, true);
    soundBuzzer(3, 100);
    displayMessage("WiFi Offline!", "Cannot Submit", 1000);
    setLed(false, false);
    showReadyScreen();
    return;
  }

  DynamicJsonDocument doc(256);
  doc["fingerprint_id"] = fingerprintId;
  doc["mode"] = currentMode;
  doc["device_id"] = DEVICE_ID;
  String requestBody;
  serializeJson(doc, requestBody);

  String response;
  int httpCode =
      postJsonWithRetry("/api/attendance/biometric", requestBody, response, 2);

  if (httpCode == 200 || httpCode == 201) {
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
    Serial.println("Backend unreachable.");
    displayMessage("Backend Offline!", "Retry in 5s", 900);
    setLed(false, false);
  }

  showReadyScreen();
}

inline void sendHeartbeat() {
  if (WiFi.status() != WL_CONNECTED)
    return;

  DynamicJsonDocument doc(256);
  doc["device_id"] = DEVICE_ID;
  doc["ip"] = WiFi.localIP().toString();
  doc["rssi"] = WiFi.RSSI();
  doc["sensor_ok"] = sensorOnline;
  doc["free_heap"] = ESP.getFreeHeap();
  doc["version"] = FIRMWARE_VERSION;

  String body;
  serializeJson(doc, body);

  String res;
  int httpCode = postJsonWithRetry("/api/hardware/ping", body, res, 1);

  if (httpCode == 200) {
    Serial.println("Polling successful.");
    currentPollInterval = PING_INTERVAL_MS;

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
        Serial.println("[JSON] Valid configUpdate received.");
        preferences.begin("biosmart", false);
        preferences.putString("ssid", newSsid);
        preferences.putString("pass", newPass != nullptr ? newPass : "");
        preferences.putString("url", newServer);
        preferences.end();

        wifiSSID = String(newSsid);
        wifiPassword = String(newPass != nullptr ? newPass : "");
        apiBaseUrl = String(newServer);
        displayMessage("Config Updated!", "Reconnecting...", 1200);
        soundBuzzer(2, 100);
        WiFi.disconnect(false);
        WiFi.begin(wifiSSID.c_str(), wifiPassword.c_str());
      } else {
        Serial.println("[JSON] configUpdate missing wifi_ssid or server_url.");
      }
    } else {
      Serial.println("[JSON] No configUpdate.");
    }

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
        handleEnrollmentMode(targetSlot, empId, empName);
      } else {
        Serial.println(
            "[JSON] Ignoring pendingEnrollment with invalid slot 0.");
      }
    } else {
      Serial.println("No pending enrollment.");
    }
  } else {
    Serial.println("Backend unreachable.");
    Serial.println("Retrying in 5 seconds.");
    currentPollInterval = RETRY_INTERVAL_MS;
  }
}

#endif
