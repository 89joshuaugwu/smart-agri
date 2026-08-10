/*
  Smart Agriculture System - Wokwi Simulation
  ESP32 + DHT22 (temperature/humidity) + Soil Moisture Sensor

  This sketch reads simulated sensor values and sends them as JSON
  to your live Next.js API endpoint (deployed on Vercel) via HTTPS POST.

  HOW TO USE:
  1. Go to https://wokwi.com, create a new ESP32 project
  2. Paste this code into sketch.ino
  3. Copy the contents of diagram.json into the Wokwi diagram.json file
  4. Update API_ENDPOINT below with your deployed Vercel URL
  5. Click the green Play button to run the simulation
*/

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <DHT.h>

// ---------- CONFIG ----------
const char* WIFI_SSID = "Wokwi-GUEST";   // Wokwi's free virtual WiFi network
const char* WIFI_PASSWORD = "";           // No password needed on Wokwi-GUEST

// Replace with your deployed Vercel URL once you deploy the Next.js app
const char* API_ENDPOINT = "https://smart-agri-web-monitor.vercel.app/api/sensor-data";

// Optional: shared secret so random people can't spam your endpoint
const char* DEVICE_API_KEY = "farm-esp32-secret-key";

#define DHTPIN 15
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

#define SOIL_MOISTURE_PIN 34  // Analog pin

const unsigned long READ_INTERVAL_MS = 10000; // every 10s in sim (represents ~10min in real life)
unsigned long lastReadTime = 0;

void setup() {
  Serial.begin(115200);
  dht.begin();

  Serial.print("Connecting to WiFi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(300);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected!");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  if (millis() - lastReadTime >= READ_INTERVAL_MS) {
    lastReadTime = millis();
    readAndSendData();
  }
}

void readAndSendData() {
  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();

  int rawSoil = analogRead(SOIL_MOISTURE_PIN); // 0 (wet) - 4095 (dry) on ESP32 ADC
  float soilMoisturePercent = map(rawSoil, 4095, 0, 0, 100);

  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("Failed to read from DHT sensor!");
    return;
  }

  Serial.println("---- Sensor Reading ----");
  Serial.printf("Temperature: %.1f C\n", temperature);
  Serial.printf("Humidity: %.1f %%\n", humidity);
  Serial.printf("Soil Moisture: %.1f %%\n", soilMoisturePercent);

  if (WiFi.status() == WL_CONNECTED) {
    WiFiClientSecure client;
    client.setInsecure(); // skip certificate validation - fine for a student project talking to Vercel/Firebase

    HTTPClient http;
    http.begin(client, API_ENDPOINT); // MUST pass the secure client, not just the URL, or HTTPS silently fails
    http.addHeader("Content-Type", "application/json");
    http.addHeader("x-api-key", DEVICE_API_KEY);

    String payload = "{";
    payload += "\"deviceId\":\"esp32-farm-01\",";
    payload += "\"temperature\":" + String(temperature, 1) + ",";
    payload += "\"humidity\":" + String(humidity, 1) + ",";
    payload += "\"soilMoisture\":" + String(soilMoisturePercent, 1);
    payload += "}";

    int responseCode = http.POST(payload);

    if (responseCode > 0) {
      Serial.printf("Data sent! HTTP response: %d\n", responseCode);
      Serial.println(http.getString());
    } else {
      Serial.printf("Error sending data: %d (%s)\n", responseCode, http.errorToString(responseCode).c_str());
    }
    http.end();
  } else {
    Serial.println("WiFi not connected, skipping send.");
  }

  Serial.println("------------------------\n");
}
