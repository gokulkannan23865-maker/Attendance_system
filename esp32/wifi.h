#ifndef WIFI_HELPER_H
#define WIFI_HELPER_H

#include <WiFi.h>
#include <Preferences.h>
#include "config.h"
#include "secrets.h"
#include "lcd.h"

extern Preferences preferences;
extern String wifiSSID;
extern String wifiPassword;
extern String apiBaseUrl;
extern bool wifiWasConnected;
extern unsigned long lastWifiRetryMs;
extern unsigned long lastPingTime;
extern unsigned long currentPollInterval;

inline void loadNetworkConfig() {
  preferences.begin("biosmart", true);
  wifiSSID     = preferences.getString("ssid", WIFI_NAME);
  wifiPassword = preferences.getString("pass", WIFI_PASSWORD);
  apiBaseUrl   = preferences.getString("url", DEFAULT_BACKEND_URL);
  preferences.end();

  // Auto-migrate any stale local dev URL stored in NVS flash to production Render URL
  if (apiBaseUrl.length() == 0 || apiBaseUrl.indexOf("172.23.") >= 0 || apiBaseUrl.indexOf(":5000") >= 0) {
    apiBaseUrl = String(DEFAULT_BACKEND_URL);
  }
}

inline void printConnectionBanner() {
  Serial.println("========================");
  Serial.println("WiFi Connected");
  Serial.printf("IP: %s\n", WiFi.localIP().toString().c_str());
  Serial.printf("Backend: %s\n", apiBaseUrl.c_str());
  Serial.printf("Device ID: %s\n", DEVICE_ID);
  Serial.println("Polling...");
  Serial.println("========================");
}

inline void connectWiFi() {
  displayMessage("Connecting WiFi", wifiSSID.c_str());
  Serial.printf("[WiFi] Connecting to %s", wifiSSID.c_str());

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(wifiSSID.c_str(), wifiPassword.c_str());

  uint8_t attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 25) {
    delay(400);
    Serial.print(".");
    attempts++;
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    wifiWasConnected = true;
    printConnectionBanner();
    displayMessage("WiFi Connected!", WiFi.localIP().toString().c_str(), 1000);
  } else {
    wifiWasConnected = false;
    Serial.println("[WiFi] Initial connection pending. Will auto-reconnect in loop.");
    displayMessage("WiFi Pending...", "Auto Reconnect", 1000);
  }
}

inline void checkWiFiConnection() {
  wl_status_t status = WiFi.status();

  if (status == WL_CONNECTED) {
    if (!wifiWasConnected) {
      wifiWasConnected = true;
      Serial.println("WiFi Reconnected");
      printConnectionBanner();
      // Trigger immediate polling on reconnection
      lastPingTime = 0;
      currentPollInterval = 0;
    }
    return;
  }

  // WiFi disconnected
  if (wifiWasConnected) {
    wifiWasConnected = false;
    Serial.println("[WiFi] Lost connection...");
    Serial.println("Reconnecting...");
  }

  // Non-blocking reconnect attempt every 5 seconds (no reboot)
  if (millis() - lastWifiRetryMs >= 5000) {
    lastWifiRetryMs = millis();
    Serial.println("Reconnecting...");
    WiFi.disconnect(false);
    WiFi.begin(wifiSSID.c_str(), wifiPassword.c_str());
  }
}

#endif
