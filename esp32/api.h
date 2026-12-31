#ifndef API_HELPER_H
#define API_HELPER_H

#include <HTTPClient.h>
#include <ArduinoJson.h>
#include "config.h"
#include "secrets.h"
#include "wifi.h"
#include "lcd.h"
#include "fingerprint.h"

extern String currentMode;

inline void showReadyScreen() {
  if (currentMode == "CHECK_IN") {
    displayMessage("Mode: ENTER (IN)", "Place Finger...");
  } else {
    displayMessage("Mode: LEAVE(OUT)", "Place Finger...");
  }
}

inline void handleEnrollmentMode(uint16_t targetSlot, const char* empId, const char* empName) {
  displayMessage("ENROLL MODE", empName, 1200);
  soundBuzzer(2, 80);

  uint8_t result = enrollFingerprintSlot(targetSlot);

  HTTPClient http;
  String endpoint = apiBaseUrl + "/api/hardware/enroll/complete";
  http.begin(endpoint);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", DEVICE_SECRET);

  StaticJsonDocument<256> doc;
  doc["employee_id"]    = empId;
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
  http.POST(body);
  http.end();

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

  HTTPClient http;
  String endpoint = apiBaseUrl + "/api/attendance/biometric";
  http.begin(endpoint);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", DEVICE_SECRET);
  http.setTimeout(HTTP_TIMEOUT_MS);

  StaticJsonDocument<256> doc;
  doc["fingerprint_id"] = fingerprintId;
  doc["mode"]           = currentMode;
  doc["device_id"]      = DEVICE_ID;
  String requestBody;
  serializeJson(doc, requestBody);

  int httpCode = http.POST(requestBody);
  String response = http.getString();
  http.end();

  Serial.printf("[HTTP] POST %s (Mode: %s) -> Code %d\n", endpoint.c_str(), currentMode.c_str(), httpCode);

  if (httpCode == 200 || httpCode == 201) {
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

inline void sendHeartbeat() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  String endpoint = apiBaseUrl + "/api/hardware/ping";
  http.begin(endpoint);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", DEVICE_SECRET);
  http.setTimeout(HTTP_TIMEOUT_MS);

  StaticJsonDocument<256> doc;
  doc["device_id"] = DEVICE_ID;
  doc["ip"]        = WiFi.localIP().toString();
  doc["rssi"]      = WiFi.RSSI();
  doc["sensor_ok"] = sensorOnline;
  doc["free_heap"] = ESP.getFreeHeap();
  doc["version"]   = FIRMWARE_VERSION;

  String body;
  serializeJson(doc, body);
  int httpCode = http.POST(body);

  if (httpCode == 200) {
    String res = http.getString();
    StaticJsonDocument<512> resDoc;
    DeserializationError err = deserializeJson(resDoc, res);

    if (!err && resDoc.containsKey("configUpdate") && !resDoc["configUpdate"].isNull()) {
      const char* newSsid   = resDoc["configUpdate"]["wifi_ssid"] | "";
      const char* newPass   = resDoc["configUpdate"]["wifi_password"] | "";
      const char* newServer = resDoc["configUpdate"]["server_url"] | "";

      if (strlen(newSsid) > 0 && strlen(newServer) > 0) {
        preferences.begin("biosmart", false);
        preferences.putString("ssid", newSsid);
        preferences.putString("pass", newPass);
        preferences.putString("url", newServer);
        preferences.end();

        displayMessage("Config Updated!", "Rebooting ESP32", 1500);
        soundBuzzer(2, 100);
        http.end();
        ESP.restart();
      }
    }

    if (!err && resDoc.containsKey("pendingEnrollment") && !resDoc["pendingEnrollment"].isNull()) {
      uint16_t targetSlot = resDoc["pendingEnrollment"]["fingerprintId"] | 0;
      const char* empName = resDoc["pendingEnrollment"]["employeeName"] | "New Employee";
      const char* empId   = resDoc["pendingEnrollment"]["employeeId"] | "";
      if (targetSlot > 0) {
        handleEnrollmentMode(targetSlot, empId, empName);
      }
    }
  }
  http.end();
}

#endif
