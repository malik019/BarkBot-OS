const int PIN_VRX = 34;
const int PIN_VRY = 35;
const int PIN_SW  = 32;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_SW, INPUT_PULLUP);
  analogReadResolution(12);
  analogSetPinAttenuation(PIN_VRX, ADC_11db);
  analogSetPinAttenuation(PIN_VRY, ADC_11db);

  delay(500);
  Serial.println("Joystick serial test started (VRx=34, VRy=35, SW=32)");
}

void loop() {
  int x = analogRead(PIN_VRX);
  int y = analogRead(PIN_VRY);
  int sw = digitalRead(PIN_SW); // LOW = pressed

  Serial.printf("VRx: %4d | VRy: %4d | SW: %s\n", x, y, (sw == LOW) ? "PRESSED" : "RELEASED");
  delay(150);
}
