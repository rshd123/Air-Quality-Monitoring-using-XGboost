#include <DHT.h>
#include <HardwareSerial.h>
#include "xgb_model.h"

// ===== DHT11 =====
#define DHTPIN 4
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

// ===== PMS7003 =====
HardwareSerial pmsSerial(2);
#define PMS_RX 16
#define PMS_TX 17

uint8_t buffer[32];

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("IoT Air Monitoring System Starting...");

  dht.begin();

  // PMS7003 Serial
  pmsSerial.begin(9600, SERIAL_8N1, PMS_RX, PMS_TX);
}

void loop() {

  Serial.println("================================");

  // ----- Read DHT11 -----
  float humidity = dht.readHumidity();
  float temperature = dht.readTemperature();

  if (isnan(humidity) || isnan(temperature)) {
    Serial.println("DHT11 Read Failed!");
    delay(2000);
    return;
  }

  // ----- Read PMS7003 -----
  uint16_t pm25 = 0;
  uint16_t pm10 = 0;

  while (pmsSerial.available()) {
    if (pmsSerial.read() == 0x42) {
      if (pmsSerial.peek() == 0x4D) {

        pmsSerial.read();
        pmsSerial.readBytes(buffer, 30);

        pm25 = (buffer[6] << 8) | buffer[7];
        pm10 = (buffer[8] << 8) | buffer[9];

        break;
      }
    }
  }

  // =============================
  // ===== XGBoost Prediction ====
  // =============================

  float features[4] = {
    (float)pm25,
    (float)pm10,
    temperature,
    humidity
  };

  float outputs[6];
  score(features, outputs);

  int predictedClass = 0;
  float maxScore = outputs[0];

  for (int i = 1; i < 6; i++) {
    if (outputs[i] > maxScore) {
      maxScore = outputs[i];
      predictedClass = i;
    }
  }

  String aqiLabel;

  switch(predictedClass) {
    // aqiLabel = "Good"; break;
    case 1: aqiLabel = "Satisfactory"; break;
    case 2: aqiLabel = "Moderate"; break;
    case 3: aqiLabel = "Good"; break;
    case 4: aqiLabel = "Very Poor"; break;
    case 5: aqiLabel = "Severe"; break;
    default: aqiLabel = "Unknown"; break;
  }

  // ----- Print Results -----
  Serial.print("Temperature: "); Serial.println(temperature);
  Serial.print("Humidity: "); Serial.println(humidity);
  Serial.print("PM2.5: "); Serial.println(pm25);
  Serial.print("PM10: "); Serial.println(pm10);
  Serial.print("Predicted Class Index: "); Serial.println(predictedClass);
  Serial.print("AQI Category: "); Serial.println(aqiLabel);

  delay(5000); // update every 5 sec
}