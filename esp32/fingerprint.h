#ifndef FINGERPRINT_HELPER_H
#define FINGERPRINT_HELPER_H

#include <Adafruit_Fingerprint.h>
#include "config.h"
#include "lcd.h"

extern HardwareSerial mySerial;
extern Adafruit_Fingerprint finger;
extern bool sensorOnline;

inline void initFingerprintSensor() {
  mySerial.begin(FINGERPRINT_BAUD, SERIAL_8N1, FINGERPRINT_RX, FINGERPRINT_TX);
  delay(100);
  if (finger.verifyPassword()) {
    sensorOnline = true;
    Serial.println("[Sensor] R307 / AS608 Fingerprint Sensor Ready!");
    displayMessage("Biometric Sensor", "Ready & Online", 1000);
  } else {
    sensorOnline = false;
    Serial.println("[Sensor ERROR] Fingerprint sensor NOT detected! Check wiring.");
    displayMessage("Sensor Error!", "Check Wiring", 1500);
  }
}

inline uint8_t enrollFingerprintSlot(uint16_t id) {
  int p = -1;
  displayMessage("Place Finger...", "Step 1 of 2");

  unsigned long timeout = millis() + 20000;
  while (p != FINGERPRINT_OK) {
    p = finger.getImage();
    if (millis() > timeout) return FINGERPRINT_TIMEOUT;
    delay(40);
  }

  p = finger.image2Tz(1);
  if (p != FINGERPRINT_OK) return p;

  soundBuzzer(1, 100);
  displayMessage("Remove Finger", "Wait a moment...");
  delay(1500);

  while (finger.getImage() != FINGERPRINT_NOFINGER) {
    delay(40);
  }

  displayMessage("Place Same Finger", "Step 2 of 2");
  p = -1;
  timeout = millis() + 20000;
  while (p != FINGERPRINT_OK) {
    p = finger.getImage();
    if (millis() > timeout) return FINGERPRINT_TIMEOUT;
    delay(40);
  }

  p = finger.image2Tz(2);
  if (p != FINGERPRINT_OK) return p;

  displayMessage("Creating Model", "Processing...");
  p = finger.createModel();
  if (p != FINGERPRINT_OK) return p;

  return finger.storeModel(id);
}

#endif
