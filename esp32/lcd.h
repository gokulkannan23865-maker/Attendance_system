#ifndef LCD_HELPER_H
#define LCD_HELPER_H

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include "config.h"

extern LiquidCrystal_I2C lcd;

inline void setLed(bool greenState, bool redState) {
  digitalWrite(PIN_GREEN_LED, greenState ? HIGH : LOW);
  digitalWrite(PIN_RED_LED, redState ? HIGH : LOW);
}

inline void soundBuzzer(uint8_t beeps, uint16_t durationMs = 100) {
  for (uint8_t i = 0; i < beeps; i++) {
    digitalWrite(PIN_BUZZER, HIGH);
    delay(durationMs);
    digitalWrite(PIN_BUZZER, LOW);
    if (i < beeps - 1) delay(80);
  }
}

inline void displayMessage(const char* line1, const char* line2 = "", uint16_t delayMs = 0) {
  lcd.clear();
  lcd.setCursor(0, 0);
  if (line1 != nullptr) {
    lcd.print(line1);
  }
  if (line2 != nullptr && strlen(line2) > 0) {
    lcd.setCursor(0, 1);
    lcd.print(line2);
  }
  if (delayMs > 0) delay(delayMs);
}

inline void initDisplayAndIndicators() {
  pinMode(PIN_GREEN_LED, OUTPUT);
  pinMode(PIN_RED_LED, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_BTN_ENTER, INPUT_PULLUP);
  pinMode(PIN_BTN_LEAVE, INPUT_PULLUP);

  setLed(false, false);
  digitalWrite(PIN_BUZZER, LOW);

  Wire.begin(I2C_SDA, I2C_SCL);
  lcd.init();
  lcd.backlight();
  lcd.clear();
  displayMessage("Juicy Hut", "System Booting...", 1000);
}

#endif
