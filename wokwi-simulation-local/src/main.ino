#include <WiFi.h>
#include <WiFiClient.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <DHT.h>

const char* WIFI_SSID = "Wokwi-GUEST";
const char* WIFI_PASSWORD = "";

// Deployed dashboard (works with Wokwi's public or local IoT gateway):
const char* API_ENDPOINT = "https://smart-agri-web-monitor.vercel.app/api/sensor-data";
// To post to `npm run dev` locally, use the line below instead. The Wokwi
// private/local IoT gateway must be active; localhost means the ESP32 itself.
// const char* API_ENDPOINT = "http://host.wokwi.internal:3000/api/sensor-data";
const char* DEVICE_API_KEY = "farm-esp32-secret-key";

constexpr uint8_t DHT_PIN = 15;
constexpr uint8_t SOIL_MOISTURE_PIN = 34;
constexpr unsigned long READ_INTERVAL_MS = 10000;
constexpr unsigned long WIFI_TIMEOUT_MS = 15000;
DHT dht(DHT_PIN, DHT22);
unsigned long lastReadTime = 0;

bool connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return true;
  Serial.print("Connecting to Wokwi-GUEST");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD, 6);
  const unsigned long startedAt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startedAt < WIFI_TIMEOUT_MS) {
    delay(250);
    Serial.print(".");
  }
  Serial.println();
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi timed out; the simulator will retry.");
    return false;
  }
  Serial.print("WiFi connected: ");
  Serial.println(WiFi.localIP());
  return true;
}

void sendReading(float temperature, float humidity, float soilMoisture) {
  WiFiClient plainClient;
  WiFiClientSecure secureClient;
  secureClient.setInsecure();
  secureClient.setHandshakeTimeout(10);
  WiFiClient& client = String(API_ENDPOINT).startsWith("https://")
    ? static_cast<WiFiClient&>(secureClient) : plainClient;

  HTTPClient http;
  http.setConnectTimeout(10000);
  http.setTimeout(10000);
  if (!http.begin(client, API_ENDPOINT)) {
    Serial.println("Could not start the HTTP request.");
    return;
  }
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", DEVICE_API_KEY);
  String payload = "{\"deviceId\":\"esp32-farm-01\",\"temperature\":";
  payload += String(temperature, 1) + ",\"humidity\":" + String(humidity, 1);
  payload += ",\"soilMoisture\":" + String(soilMoisture, 1) + "}";

  const int status = http.POST(payload);
  Serial.printf("POST %d\n", status);
  if (status <= 0) Serial.println(HTTPClient::errorToString(status));
  else Serial.println(http.getString());
  if (status == 401) Serial.println("DEVICE_API_KEY does not match the website.");
  http.end();
}

void readAndSendData() {
  const float temperature = dht.readTemperature();
  const float humidity = dht.readHumidity();
  const int rawSoil = analogRead(SOIL_MOISTURE_PIN);
  const float soilMoisture = constrain((4095.0F - rawSoil) * 100.0F / 4095.0F, 0.0F, 100.0F);
  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("DHT22 read failed. Check DATA -> GPIO 15.");
    return;
  }
  Serial.printf("Temperature %.1f C | Humidity %.1f %% | Soil %.1f %% (ADC %d)\n",
    temperature, humidity, soilMoisture, rawSoil);
  if (connectWiFi()) sendReading(temperature, humidity, soilMoisture);
}

void setup() {
  Serial.begin(115200);
  Serial.println("\nSmart Agri local Wokwi firmware - built " __DATE__ " " __TIME__);
  Serial.printf("Endpoint: %s\n", API_ENDPOINT);
  dht.begin();
  analogReadResolution(12);
  WiFi.mode(WIFI_STA);
  connectWiFi();
  lastReadTime = millis() - READ_INTERVAL_MS;
}

void loop() {
  delay(10);
  if (millis() - lastReadTime < READ_INTERVAL_MS) return;
  lastReadTime = millis();
  readAndSendData();
}

