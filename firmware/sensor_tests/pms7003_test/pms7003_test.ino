// PMS7003 test sketch: prints PM1.0 / PM2.5 / PM10 (atmospheric environment values)
// Wiring: PMS7003 TX -> GPIO16 (RX2), PMS7003 RX -> GPIO17 (TX2)

#include <HardwareSerial.h>

HardwareSerial pmsSerial(2);   // Use UART2

#define RXD2 16   // ESP32 RX2  (connect to PMS TX)
#define TXD2 17   // ESP32 TX2  (connect to PMS RX)

// Frame: 0x42 0x4D | len(2) | PM1.0 CF1 | PM2.5 CF1 | PM10 CF1 | PM1.0 atm | PM2.5 atm | PM10 atm | ... | checksum(2)
// After the two header bytes are consumed, buffer[] holds bytes 2..31 of the frame.
uint8_t buffer[30];

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("PMS7003 Test Starting...");

  pmsSerial.begin(9600, SERIAL_8N1, RXD2, TXD2);
}

void loop() {

  if (pmsSerial.available() >= 32) {

    if (pmsSerial.read() == 0x42) {
      if (pmsSerial.read() == 0x4D) {

        pmsSerial.readBytes(buffer, 30);

        // Checksum = sum of all bytes before it, including the 0x42 0x4D header
        uint16_t sum = 0x42 + 0x4D;
        for (int i = 0; i < 28; i++) sum += buffer[i];
        uint16_t checksum = (buffer[28] << 8) | buffer[29];
        if (sum != checksum) {
          Serial.println("Checksum mismatch, frame skipped");
          return;
        }

        uint16_t pm1  = (buffer[8] << 8) | buffer[9];    // PM1.0 atmospheric
        uint16_t pm25 = (buffer[10] << 8) | buffer[11];  // PM2.5 atmospheric
        uint16_t pm10 = (buffer[12] << 8) | buffer[13];  // PM10  atmospheric

        Serial.println("------ Air Quality Data ------");
        Serial.print("PM1.0: ");
        Serial.print(pm1);
        Serial.println(" ug/m3");

        Serial.print("PM2.5: ");
        Serial.print(pm25);
        Serial.println(" ug/m3");

        Serial.print("PM10: ");
        Serial.print(pm10);
        Serial.println(" ug/m3");

        Serial.println("------------------------------");
      }
    }
  }
}
