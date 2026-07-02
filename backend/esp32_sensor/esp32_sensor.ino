/**
 * Smart Crop Yield Platform — ESP32 Sensor Node
 * -----------------------------------------------
 * Posts temperature, humidity, soil moisture and NPK readings to the
 * deployed FastAPI backend on Render via HTTPS (port 443).
 *
 * Board    : ESP32 Dev Module (or any ESP32)
 * Libraries: WiFi, WiFiClientSecure, HTTPClient, DHT sensor library
 *            (install via Arduino Library Manager)
 *
 * SETUP:
 *   1. Replace WIFI_SSID and WIFI_PASSWORD with your network credentials.
 *   2. SERVER_HOST is already set to the live Render backend.
 *   3. Upload to your ESP32.
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include "DHT.h"

// ─── Wi-Fi credentials ────────────────────────────────────────────────────────
#define WIFI_SSID       "YOUR_WIFI_SSID"
#define WIFI_PASSWORD   "YOUR_WIFI_PASSWORD"

// ─── Backend target ───────────────────────────────────────────────────────────
// Live Render deployment — HTTPS on port 443
#define SERVER_HOST     "smart-crop-yield-platform-12.onrender.com"
#define SERVER_PORT     443
#define SERVER_PATH     "/api/sensors"

// ─── DHT sensor ───────────────────────────────────────────────────────────────
#define DHTPIN          4          // GPIO pin connected to DHT DATA
#define DHTTYPE         DHT22      // DHT11 or DHT22
DHT dht(DHTPIN, DHTTYPE);

// ─── Soil moisture ────────────────────────────────────────────────────────────
#define SOIL_ADC_PIN    34         // Analog pin for capacitive soil sensor
#define SOIL_DRY        3500       // ADC reading when completely dry
#define SOIL_WET        1200       // ADC reading when fully submerged

// ─── Pump relay ───────────────────────────────────────────────────────────────
#define PUMP_RELAY_PIN  26         // GPIO driving pump relay (HIGH = ON)

// ─── Posting interval ─────────────────────────────────────────────────────────
const unsigned long POST_INTERVAL_MS = 30000; // every 30 seconds
unsigned long lastPostTime = 0;

// ─── Device ID ────────────────────────────────────────────────────────────────
#define DEVICE_ID       "ESP32-FARM-01"

// ─────────────────────────────────────────────────────────────────────────────

void connectWiFi() {
  Serial.print("[WiFi] Connecting to ");
  Serial.print(WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("[WiFi] Connected! IP: ");
  Serial.println(WiFi.localIP());
}

/**
 * Map raw ADC value to 0-100 % soil moisture.
 * Higher ADC = drier (capacitive sensors are inverted).
 */
int soilMoisturePercent(int raw) {
  int pct = map(raw, SOIL_DRY, SOIL_WET, 0, 100);
  return constrain(pct, 0, 100);
}

void postSensorData() {
  float temperature  = dht.readTemperature();
  float humidity     = dht.readHumidity();
  int   soilRaw      = analogRead(SOIL_ADC_PIN);
  int   soilMoisture = soilMoisturePercent(soilRaw);
  bool  pumpOn       = digitalRead(PUMP_RELAY_PIN) == HIGH;

  // Validate DHT reading
  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("[DHT] Read failed — skipping POST");
    return;
  }

  // ── Optional NPK values (replace with real sensor reads if available) ──
  float nitrogen    = 42.0;
  float phosphorus  = 18.5;
  float potassium   = 205.0;
  float soilPh      = 6.5;
  float rainfall    = 0.0;

  // Build JSON payload
  String payload = "{";
  payload += "\"temperature\":"  + String(temperature, 1) + ",";
  payload += "\"humidity\":"     + String(humidity, 1)    + ",";
  payload += "\"soil_moisture\":" + String(soilMoisture)  + ",";
  payload += "\"soil_raw\":"     + String(soilRaw)        + ",";
  payload += "\"soil_ph\":"      + String(soilPh, 1)      + ",";
  payload += "\"rainfall\":"     + String(rainfall, 1)    + ",";
  payload += "\"nitrogen\":"     + String(nitrogen, 1)    + ",";
  payload += "\"phosphorus\":"   + String(phosphorus, 1)  + ",";
  payload += "\"potassium\":"    + String(potassium, 1)   + ",";
  payload += "\"pump_status\":\"" + String(pumpOn ? "ON" : "OFF") + "\",";
  payload += "\"esp32_status\":\"online\",";
  payload += "\"device_id\":\""  + String(DEVICE_ID) + "\"";
  payload += "}";

  Serial.println("[POST] Payload: " + payload);

  // ── WiFiClientSecure with setInsecure() ──────────────────────────────────
  // Render uses a Let's Encrypt cert. setInsecure() skips certificate
  // verification — suitable for IoT nodes where embedding a CA is impractical.
  WiFiClientSecure client;
  client.setInsecure();   // ← allows HTTPS without a stored root CA

  HTTPClient http;
  String url = "https://" + String(SERVER_HOST) + String(SERVER_PATH);
  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");

  int httpCode = http.POST(payload);
  if (httpCode > 0) {
    Serial.print("[HTTP] Response code: ");
    Serial.println(httpCode);
    if (httpCode == 200 || httpCode == 201) {
      Serial.println("[HTTP] Data posted successfully");
      Serial.println("[HTTP] Response: " + http.getString());
    } else {
      Serial.println("[HTTP] Unexpected code: " + http.getString());
    }
  } else {
    Serial.println("[HTTP] POST failed: " + http.errorToString(httpCode));
  }

  http.end();
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  pinMode(PUMP_RELAY_PIN, INPUT); // read-only; pump is controlled externally

  connectWiFi();
  Serial.println("[System] ESP32 Sensor Node ready");
  Serial.println("[System] Target: https://" + String(SERVER_HOST) + String(SERVER_PATH));
}

void loop() {
  // Reconnect if Wi-Fi dropped
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Disconnected — reconnecting...");
    connectWiFi();
  }

  unsigned long now = millis();
  if (now - lastPostTime >= POST_INTERVAL_MS) {
    lastPostTime = now;
    postSensorData();
  }
}
