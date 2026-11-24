# 🐾 BarkBot OS (ToadiPup)

> **Status:** Actief — Sprint 1 (Hardware & Architectuur)  
> **Hardware:** EEVE Toadi / Willow (NVIDIA Jetson Nano) + ESP32-S3 Honden-Pod  
> **Netwerk:** 100% Lokaal (LAN-only, geen cloudverbinding nodig)  

---

## 🎯 Projectdoel
De EEVE Toadi robotmaaier ombouwen tot een **autonome indoor AI-hondenvriend, trainer en slimme thuisrover**. Het bestaande onderstel, de 4K nachtzichtcamera, luidspreker, accu en het laadstation worden hergebruikt en uitgebreid met een modulaire webinterface en snoepjesdispenser.

### Kernfuncties
- **Speelkameraad:** Herkent en volgt de hond zelfstandig en reageert met speelse bewegingen ("kwispelen"), blafgeluiden en een trektouw achteraan.
- **Automatische Hondentrainer:** Geeft stemcommando's (*"Zit"*, *"Blijf"*), controleert de houding via AI-camera, geeft een klikkergeluid en beloont met een brokje.
- **Modulaire Webinterface:** Bestuurbaar vanaf elke smartphone of pc met live videostream, virtuele joystick en uitbreidbare plug-in modi.

---

## 🏗️ Hardware-architectuur

![BarkBot OS Hardware Blokdiagram](docs/BarkBot-OS.jpg)

### [A] Interne Toadi Hardware (Hergebruikte Basis)

| Component | Specificatie | Functie in BarkBot OS | Status |
| :--- | :--- | :--- | :--- |
| **Hoofdcomputer** | NVIDIA Jetson Nano (4-core ARM + 128-core GPU) | Linux OS (eOS), FastAPI webserver & YOLOv8 AI | ✅ Actief |
| **Camera** | 4K RGB + IR-verlichting | Hondendetectie, houdingsherkenning (`Zit`/`Sta`) & live stream | ✅ Actief |
| **Aandrijving** | 2x Borstelloze wielmotoren + encoders | Rijden, draaien en speels "kwispelen" | ⚠️ Snelheid begrenzen |
| **Voeding** | Li-Ion accu (24V) + Laadstation | Zelfstandig dokken en opladen | ✅ Actief |
| **Audio & Scherm** | Ingebouwde luidspreker + Front display | Stemcommando's, klikker, blafgeluiden & oog-animaties | ✅ Actief |
| **Veiligheid** | Bots- & kantelsensoren | Directe hardware-noodstop bij botsing | ✅ Actief |
| **Maaidek** | Maaikop + 4 messen | **Verwijderd** voor veiligheid van hond en vloer | 🛠️ Te demonteren |

### [B] Externe Honden-Pod (Bovenop Gemonteerde Uitbreiding)

| Component | Specificatie | Functie in BarkBot OS | Interface |
| :--- | :--- | :--- | :--- |
| **Sub-controller** | ESP32-S3 Dev Board | Stuurt snoepjesautomaat, LED's en trap-sensoren aan | Lokale Wi-Fi (HTTP/MQTT) |
| **Snoepjesautomaat** | MG996R Servo + 3D-geprinte vijzel | Geeft 1 brokje per keer als beloning | PWM (ESP32) |
| **Trapbeveiliging** | 2x VL53L0X ToF afstandssensoren | Detecteert afgrond/trap en stuurt noodstop | I2C (ESP32) |
| **Sfeerverlichting** | WS2812B NeoPixel RGB-strip | Visuele feedback (Groen = beloning, Blauw = luisteren) | Data-pin (ESP32) |
| **Speelmodule** | Flexibele veer + trektouw achteraan | Veilig trek- en achtervolgingsspel | Mechanisch |
| **Voeding Pod** | 10.000mAh USB Powerbank | Eigen 5V-voeding los van de maaier-accu | USB |

---

## 🚀 Agile Roadmap (Sprints)

- [x] **Sprint 1 — Story 1.1:** Hardware-architectuur en blokdiagram ontwerpen (`BarkBot-OS.drawio`).
- [ ] **Sprint 1 — Story 1.2:** Maaidek/messen verwijderen, bodemplaat afdichten en wielen binnenvriendelijk maken.
- [ ] **Sprint 1 — Story 1.3:** Vast LAN-IP instellen, internettoegang blokkeren en lokale `:8080` API testen.
- [ ] **Sprint 2 — Story 2.1:** Python **FastAPI** backend met WebSockets opzetten.
- [ ] **Sprint 2 — Story 2.2:** Mobiele webinterface bouwen (live camera, begrensde joystick, `Kwispel`, `Blaf`, `Dokken`).
- [ ] **Sprint 3 — Story 3.1:** ESP32-S3 Honden-Pod bedraden (snoepjesservo, NeoPixels, ToF-trapbeveiliging).
- [ ] **Sprint 3 — Story 3.2:** `Geef Snoepje`-knop en automatische trap-noodstop koppelen aan webinterface.
- [ ] **Sprint 4 — Story 4.1:** YOLOv8 hondendetectie en "Volg mij"-modus activeren op de Jetson GPU.
- [ ] **Sprint 4 — Story 4.2:** Automatische `"Zit"`-trainingsloop met klikker, beloning en trainingslogboek.

---

## 📝 Architecture Decision Records (ADR)
- **ADR-001 (2026-11-24) — Volledige LAN-isolatie:** Na het faillissement van EEVE in juli 2026 wordt alle WAN/internettoegang van de Toadi op routerniveau geblokkeerd zodat het systeem 100% lokaal draait zonder cloud-timeouts.
- **ADR-002 (2026-11-24) — Draadloze ESP32 uitbreidings-pod:** Nieuwe sensoren en actuatoren worden via een losse ESP32-S3 over Wi-Fi aangestuurd om de waterdichte Toadi-behuizing en het moederbord intact te houden.

### [C] Spanningsniveaus & Voedingsrails (Power Map)

| Deelsysteem / Rail | Spanningsniveau | Opmerkingen & Controle |
| :--- | :--- | :--- |
| **Netadapter Ingang** | **100–240V AC (50/60 Hz)** | Standaard Belgisch stopcontact naar EEVE-voedingsblok |
| **Laadstation Contacten** | **~24V – 29.4V DC** | Controleer exacte output op label van de EEVE-adapter |
| **Interne Li-Ion Accu** | **21.6V–25.2V nominaal** (~18V–29.4V) | Beveiligd door interne BMS (15–30 min laden bij diepontlading) |
| **Wielmotoren** | **24V DC** (Accuspanning) | Rechtstreeks via interne borstelloze motordrivers |
| **NVIDIA Jetson Nano** | **5.0V DC** (tot 4A) | Omlaag geregeld via interne DC-DC buck-converter |
| **Camera, Audio & Logica** | **3.3V & 1.8V DC** | Interne rails op het Jetson carrier board (MIPI, UART, GPIO) |
| **Externe Honden-Pod** | **5.0V DC** (USB Powerbank) | Aparte 5V-voeding voor ESP32-S3, servo en NeoPixels |
