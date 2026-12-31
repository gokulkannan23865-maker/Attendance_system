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

inline void loadNetworkConfig() {
  preferences.begin("biosmart", true);
  wifiSSID     = preferences.getString("ssid", WIFI_NAME);
  wifiPassword = preferences.getString("pass", WIFI_PASSWORD);
  apiBaseUrl   = preferences.getString("url", API_BASE_URL);
  preferences.end();
  Serial.printf("[Config] Device: %s | SSID: %s | API: %s\n", DEVICE_ID, wifiSSID.c_str(), apiBaseUrl.c_str());
}

inline void connectWiFi() {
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
    Serial.printf("\n[WiFi] Connected! IP: %s\n", WiFi.localIP().toString().c_str());
    displayMessage("WiFi Connected!", WiFi.localIP().toString().c_str(), 1200);
  } else {
    Serial.println("\n[WiFi] Connection failed. Will retry in background.");
    displayMessage("WiFi Failed!", "Retrying...", 1200);
  }
}

inline void checkWiFiConnection() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Lost connection! Reconnecting...");
    WiFi.disconnect();
    WiFi.reconnect();
  }
}

#endif
