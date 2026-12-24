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

unsigned long lastSendMs = 0;
unsigned long lastPostDurationMs = 0;
const unsigned long MAX_POST_DURATION_MS = 500;
bool postInFlight = false;
unsigned long lastWifiAttemptMs = 0;
bool manualDriveSentForSession = false;
bool btnWasPressed = false;

bool postJson(const String& payload, const String& label) {
  if (WiFi.status() != WL_CONNECTED) return false;

  HTTPClient http;
  http.setTimeout(1200);
  http.begin(RELAY_URL);
  http.addHeader("Content-Type", "application/json");

  int code = http.POST(payload);
  String body = (code > 0) ? http.getString() : http.errorToString(code);
  Serial.printf("POST %s -> %d | body: %s\n", label.c_str(), code, body.c_str());
  http.end();
  return (code > 0);
}

void ensureWifi(unsigned long now) {
  if (WiFi.status() == WL_CONNECTED) {
    if (!manualDriveSentForSession) {
      Serial.printf("WiFi connected! IP: %s\n", WiFi.localIP().toString().c_str());
      manualDriveSentForSession = postJson(
        "{\"action\":\"manualDrive\",\"enabled\":true}",
        "manualDrive(true)"
      );
    }
    return;
  }

  manualDriveSentForSession = false;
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
  Serial.println("ESP32 joystick starting (no auto-stop)...");
}

void loop() {
  unsigned long now = millis();
  ensureWifi(now);

  int x = analogRead(PIN_VRX) - CENTER;
  int y = analogRead(PIN_VRY) - CENTER;
  bool btnPressed = (digitalRead(PIN_SW) == LOW);

  // SW button sends an immediate stop on press
  if (btnPressed && !btnWasPressed) {
    postJson("{\"action\":\"stop\"}", "stop(SW)");
    lastSendMs = now;
  }
  btnWasPressed = btnPressed;

  if (btnPressed || (now - lastSendMs < 450)) {
    delay(30);
    return;
  }

  if (abs(y) > DEADZONE && abs(y) >= abs(x)) {
    bool goFwd = INVERT_Y ? (y > 0) : (y < 0);
    if (goFwd) {
      postJson("{\"action\":\"moveForward\",\"speed\":0.2,\"distance\":0.2}", "moveForward");
    } else {
      postJson("{\"action\":\"moveBackward\",\"speed\":0.2,\"distance\":0.2}", "moveBackward");
    }
    lastSendMs = now;
  } else if (abs(x) > DEADZONE) {
    bool goLeft = INVERT_X ? (x > 0) : (x < 0);
    if (goLeft) {
      postJson("{\"action\":\"moveForward\",\"speed\":0.25,\"distance\":0.2,\"turnRadius\":-0.4}", "turnLeft(r=-0.4)");
    } else {
      postJson("{\"action\":\"moveForward\",\"speed\":0.25,\"distance\":0.2,\"turnRadius\":0.4}", "turnRight(r=+0.4)");
    }
    lastSendMs = now;
  }

  delay(30);
}
