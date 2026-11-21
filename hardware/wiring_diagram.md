# Hardware Wiring Diagram & Pinout Specification

## System Overview
The hardware subsystem integrates an **ESP32 DevKit V1** with an **R307 / AS608 Optical Fingerprint Module**, a **16x2 I2C Character LCD**, status indicator **LEDs (Green/Red)**, and an **Active 5V Buzzer**.

---

## 1. Components Bill of Materials (BOM)

| Component | Quantity | Operating Voltage | Notes |
|---|---|---|---|
| ESP32 DevKit V1 (30 or 38 pin) | 1 | 5V (VIN) / 3.3V Logic | Dual-Core, WiFi + Bluetooth |
| R307 or AS608 Optical Fingerprint Module | 1 | 4.2V - 6V DC | High precision optical prism scanner (UART) |
| 16x2 Character LCD + I2C Backpack (PCF8574) | 1 | 5V DC | Blue/Green backlight, address 0x27 or 0x3F |
| 5mm Green LED | 1 | 2.0V - 3.2V | Check-in / Check-out / Success indicator |
| 5mm Red LED | 1 | 1.8V - 2.2V | Access Denied / Error indicator |
| Current Limiting Resistors (220Ω - 330Ω) | 2 | - | For Green and Red LEDs |
| Active 5V Buzzer | 1 | 3.3V - 5V DC | Audible tone feedback |
| Regulated 5V 2A DC Power Adapter | 1 | 5V | Powers ESP32 VIN, R307 sensor, and LCD |
| Breadboard or Custom PCB + Jumper Wires | 1 | - | Male-to-Female & Male-to-Male |

---

## 2. Complete Pinout Interconnection Table

### A. R307 / AS608 Fingerprint Sensor -> ESP32
> **Note on R307 Wire Colors:**  
> - Red = VCC (5V)  
> - Black = GND  
> - Yellow or White = TXD (Data out of sensor into ESP32 RX2)  
> - Green = RXD (Data into sensor from ESP32 TX2)  

| Sensor Wire | Sensor Pin | ESP32 Pin | Logic Level | Function |
|---|---|---|---|---|
| Red | VCC | **VIN (5V)** | 5V | Sensor Power Supply |
| Black | GND | **GND** | 0V | Common Ground |
| Yellow / White | TXD | **GPIO 16 (RX2)** | 3.3V/5V | UART2 Receive |
| Green | RXD | **GPIO 17 (TX2)** | 3.3V | UART2 Transmit |

---

### B. 16x2 LCD with I2C Module -> ESP32

| LCD I2C Backpack Pin | ESP32 Pin | Function |
|---|---|---|
| GND | **GND** | Common Ground |
| VCC | **VIN (5V)** | LCD Power Supply |
| SDA | **GPIO 21** | I2C Serial Data |
| SCL | **GPIO 22** | I2C Serial Clock |

---

### C. Visual Status Indicators (LEDs & Buzzer) -> ESP32

| Peripheral | Positive (+) Connection | Negative (-) Connection | Notes |
|---|---|---|---|
| **Green LED** | **GPIO 18** (through 220Ω resistor) | **GND** | Lights up for 1.5s on successful punch |
| **Red LED** | **GPIO 19** (through 220Ω resistor) | **GND** | Lights up on Access Denied / Sensor error |
| **Active Buzzer** | **GPIO 5** | **GND** | Single beep on success; 3 beeps on reject |

---

## 3. Schematic Diagram (ASCII Art)

```text
                  +-----------------------------------+
                  |         ESP32 DevKit V1           |
                  |                                   |
                  |  [3V3]                     [GND]--+---> Common Ground Rail
                  |  [EN]                     [GPIO23]|
                  |  [GPIO36]                 [GPIO22]|---> LCD I2C SCL
                  |  [GPIO39]                 [GPIO01]|
                  |  [GPIO34]                 [GPIO03]|
                  |  [GPIO35]                 [GPIO21]|---> LCD I2C SDA
                  |  [GPIO32]                 [GPIO19]|---> [220Ω] ---> (+) RED LED (-) ---> GND
                  |  [GPIO33]                 [GPIO18]|---> [220Ω] ---> (+) GREEN LED (-) ---> GND
                  |  [GPIO25]                 [GPIO05]|---> (+) ACTIVE BUZZER (-) ---> GND
                  |  [GPIO26]                 [GPIO17]|---> Sensor RXD (Green)
                  |  [GPIO27]                 [GPIO16]|<--- Sensor TXD (Yellow/White)
                  |  [GPIO14]                 [GPIO04]|
                  |  [GPIO12]                 [GPIO00]|
                  |  [GPIO13]                 [GPIO02]|
                  |  [GND]                    [GPIO15]|
                  |  [VIN (5V)]<--+            [SD1]  |
                  +---------------+-------------------+
                                  |
               +------------------+-------------------+
               |                                      |
         [+5V Rail]                               [GND Rail]
             |                                        |
     +-------+-------+                        +-------+-------+
     |               |                        |               |
 LCD VCC         R307 VCC                  LCD GND         R307 GND
```

---

## 4. Hardware Assembly Best Practices

1. **Power Supply Stability:**  
   The R307 optical prism draws up to 120mA during flash capture, and the LCD backlight draws ~40mA. To prevent brownouts or ESP32 resets, power the circuit via a dedicated **5V 2A micro-USB or 5V VIN wall adapter** rather than a low-power laptop USB port.
2. **I2C Address Verification:**  
   Most standard PCF8574 backpacks default to address `0x27`. If the display backlight turns on but no text appears, check the small potentiometer on the back of the backpack to adjust the text contrast. If still blank, run an I2C scanner sketch to verify if the address is `0x3F`.
3. **UART Logic Levels:**  
   The R307 sensor UART TX/RX communicates reliably with ESP32 GPIO 16 & 17 at 57,600 baud.
