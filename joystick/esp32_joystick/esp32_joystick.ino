#include <WiFi.h>
#include <HTTPClient.h>

const char* WIFI_SSID = "hotspot";
const char* WIFI_PASS = "toadi123";
const char* RELAY_URL = "http://10.42.0.1:3001/api/act";

const int PIN_VRX = 34;
const int PIN_VRY = 35;
const int PIN_SW  = 32;

const int CENTER = 2048;
const int DEADZONE = 650;

const bool INVERT_Y = false;
const bool INVERT_X = false;

String lastState = "stop";
unsigned long lastSendMs = 0;
unsigned long lastWifiAttemptMs = 0;

bool postJson(const String& payload, const String& label) {
  if (WiFi.status() != WL_CONNECTED) return false;

  HTTPClient http;
  http.setTimeout(2500);
  http.begin(RELAY_URL);
  http.addHeader("Content-Type", "application/json");

  int code = http.POST(payload);
  Serial.printf("POST %s -> %d\n", label.c_str(), code);
  http.end();
  return (code > 0);
}

void sendState(const String& state) {
  if (state == "stop") {
    postJson("{\"action\":\"stop\"}", "stop");
  } else if (state == "forward") {
    postJson("{\"action\":\"moveForward\",\"speed\":0.2,\"distance\":0.2,\"turnRadius\":0.0}", "moveForward");
  } else if (state == "backward") {
    postJson("{\"action\":\"moveBackward\",\"speed\":0.2,\"distance\":0.2,\"turnRadius\":0.0}", "moveBackward");
  } else if (state == "spinLeft") {
    postJson("{\"action\":\"spin\",\"speed\":0.2,\"rotation\":-30}", "spin(-30)");
  } else if (state == "spinRight") {
    postJson("{\"action\":\"spin\",\"speed\":0.2,\"rotation\":30}", "spin(+30)");
  }
}

void ensureWifi(unsigned long now) {
  if (WiFi.status() == WL_CONNECTED) return;
  if (now - lastWifiAttemptMs < 5000) return;

  lastWifiAttemptMs = now;
  Serial.printf("WiFi status=%d, reconnecting to %s...\n", WiFi.status(), WIFI_SSID);
  WiFi.disconnect();
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_SW, INPUT_PULLUP);
  analogReadResolution(12);
  analogSetPinAttenuation(PIN_VRX, ADC_11db);
  analogSetPinAttenuation(PIN_VRY, ADC_11db);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  lastWifiAttemptMs = millis();
  Serial.println("ESP32 joystick starting...");
}

void loop() {
  unsigned long now = millis();
  ensureWifi(now);

  int x = analogRead(PIN_VRX) - CENTER;
  int y = analogRead(PIN_VRY) - CENTER;
  bool btnPressed = (digitalRead(PIN_SW) == LOW);

  String state = "stop";
  if (btnPressed) {
    state = "stop";
  } else if (abs(y) > DEADZONE && abs(y) >= abs(x)) {
    bool goFwd = INVERT_Y ? (y > 0) : (y < 0);
    state = goFwd ? "forward" : "backward";
  } else if (abs(x) > DEADZONE) {
    bool goLeft = INVERT_X ? (x > 0) : (x < 0);
    state = goLeft ? "spinLeft" : "spinRight";
  }

  unsigned long minInterval = (state == "spinLeft" || state == "spinRight") ? 900 : 350;
  bool stateChanged = (state != lastState);
  bool repeatAllowed = (state != "stop") && (now - lastSendMs >= minInterval);

  if (stateChanged || repeatAllowed) {
    sendState(state);
    lastState = state;
    lastSendMs = now;
  }

  delay(30);
}
