# 🐾 BarkBot OS (ToadiPup)

>> **🎓 Type:** IoT > **Status:** Actief — Sprint 1 (Hardware Inspectie & Netwerk Isolatie) Embedded Systems Stageproject (Duur: 2 maanden)  
> **Status:** Actief — Sprint 1 (Hardware Inspectie > **Status:** Actief — Sprint 1 (Hardware Inspectie & Netwerk Isolatie) Netwerk Isolatie)  
> **Hardware:** EEVE Toadi / Willow (NVIDIA Jetson Nano + STM32 Co-Processor)  
> **Kernopdracht (2 maanden):** Lokaal herstel + BMS & Telemetrie naar **InfluxDB & Grafana**  
> **Netwerk:** 100% Lokaal (LAN-only, geen cloudverbinding nodig)  

---

## 🎯 Projectdoel (Stageopdracht — 2 Maanden)

### Kernopdracht (MVP)
Een bestaande EEVE Toadi robotmaaier — waarvan de cloudondersteuning van de fabrikant is weggevallen — mechanisch en softwarematig ombouwen tot een **volledig lokaal (LAN-only) werkende en gemonitorde indoor rover**:
1. **Hardware & Netwerk Herstel:** Interne hardware (Jetson Nano, 14.8V 5Ah / 74Wh (4S Li-Ion) accu/BMS, wielmotoren, camera en laadstation) testen, veilig maken voor binnen en lokaal bereikbaar maken zonder cloudservers.
2. **Data-opslag & Grafische Webinterface (InfluxDB & Grafana):** Telemetrie en BMS-waarden (accuspanning, laadstatus, verbruik, motorstatus) uitlezen naar **InfluxDB** en visualiseren in een live **Grafana**-dashboard met basisbesturing.

### Optionele Uitbreidingen (Indien tijd beschikbaar)
- **Custom Webapplicatie (FastAPI + WebSockets):** Eigen webinterface voor directe besturing met lage vertraging (virtuele joystick, live camera, audio).
- **Honden-interactie & Edge AI:** Draadloze ESP32-S3 Honden-Pod (snoepjesdispenser + ToF-trapbeveiliging) en YOLOv8 hondendetectie / `"Zit"`-trainer op de Jetson GPU.

---

## 🏗 Hardware-architectuur

![BarkBot OS Hardware Blokdiagram](docs/BarkBot-OS.svg)

> 🔬 **Diepgaande PCB-analyse:** Bekijk het volledige [PCB Reverse-Engineering Dossier (TPCB0000008)](docs/PCB_REVERSE_ENGINEERING.md) voor de logische IC-mapping van boven- en onderzijde.

### [A] Interne Toadi Hardware (Hergebruikte Basis)

| Component | Specificatie (Geverifieerd) | Functie in BarkBot OS | Status |
| :--- | :--- | :--- | :--- |
| **Hoofdcomputer** | NVIDIA Jetson Nano (4-core ARM + 128-core GPU) | Linux OS (eOS), lokale API (`:8080`) & telemetrie-collector | ✅ Actief |
| **Co-Processor** | Gesloten MCU (vermoedelijk **STM32**, LQFP, IC's weggelaserd) | Real-time motorsturing, veiligheidsbewaking & BMS-laadregeling | 🔒 Gesloten (via Jetson) |
| **Accupakket** | **Li-Ion accupakket 14.8V 5Ah (74Wh)** (laadspanning 16.8V, max 5A, MFD 15-01-2022) | Hoofdvoeding voor elektronica en aandrijving | ✅ Geverifieerd |
| **Laadstation** | **24V DC** externe netadapter | Laadt het 14.8V 5Ah / 74Wh (4S Li-Ion) accupakket op via laadregelaar op carrier PCB | ✅ Geverifieerd |
| **Camera** | 4K RGB + IR-verlichting | Live camerastream & optionele hondendetectie | ✅ Actief |
| **Aandrijving** | 2x Borstelloze wielmotoren + encoders | Rijden, draaien en speels "kwispelen" | ⚠️ Snelheid begrenzen |
| **Audio & Scherm** | Ingebouwde luidspreker + Front display | Stemcommando's, klikker, geluiden & statusweergave | ✅ Actief |
| **Veiligheid** | Bots- & kantelsensoren | Directe hardware-noodstop bij botsing | ✅ Actief |
| **Maaidek** | Maaikop + 4 messen | **Verwijderd** voor veiligheid van hond en vloer | ✅ Gedemonteerd |

### [B] Spanningsniveaus & Voedingsrails (Power Map)

| Deelsysteem / Rail | Spanningsniveau | Opmerkingen & Controle |
| :--- | :--- | :--- |
| **Netadapter Ingang** | **100–240V AC (50/60 Hz)** | Standaard stopcontact naar EEVE 24V-voedingsblok |
| **Laadstation Contacten** | **24V DC** | Geverifieerd op EEVE-adapter; wordt intern omlaag geregeld |
| **Interne Li-Ion Accu (6 cellen)** | **14.8V nominaal / 16.8V max (5Ah, 74Wh)** | 3 cellen in serie × 2 parallel, beveiligd door interne BMS |
| **NVIDIA Jetson Nano** | **5.0V DC** (tot 4A) | Omlaag geregeld via interne DC-DC buck-converter |
| **Camera, Audio & Logica** | **3.3V & 1.8V DC** | Interne rails op het Jetson carrier board (MIPI, UART, GPIO) |
| **Externe Honden-Pod (Optioneel)** | **5.0V DC** (USB Powerbank) | Aparte 5V-voeding voor ESP32-S3, servo en NeoPixels |

### [C] Optionele Externe Honden-Pod (Sprint 4)

| Component | Specificatie | Functie | Interface |
| :--- | :--- | :--- | :--- |
| **Sub-controller** | ESP32-S3 Dev Board | Stuurt snoepjesautomaat, LED's en trap-sensoren aan | Lokale Wi-Fi (HTTP/MQTT) |
| **Snoepjesautomaat** | MG996R Servo + 3D-geprinte vijzel | Geeft 1 brokje per keer als beloning | PWM (ESP32) |
| **Trapbeveiliging** | 2x VL53L0X ToF afstandssensoren | Detecteert afgrond/trap en stuurt noodstop | I2C (ESP32) |
| **Sfeerverlichting** | WS2812B NeoPixel RGB-strip | Visuele feedback (Groen = beloning, Blauw = luisteren) | Data-pin (ESP32) |

---

## 🚀 Agile Roadmap (Sprints)

- [x] **Sprint 1 — Story 1.1:** Hardware-architectuur, schaalbaar blokdiagram (`docs/BarkBot-OS.svg`) en documentatie opzetten.
- [x] **Sprint 1 — Story 1.2 & 1.3:** Droge schoonmaak, 24V-check, PCB-inspectie (14.8V 5Ah / 74Wh (4S Li-Ion) / STM32) en demontage maaidek.
- [ ] **Sprint 1 — Story 1.4:** Vast LAN-IP instellen, internettoegang blokkeren en lokale `:8080` API + BMS-waarden testen.
- [ ] **Sprint 2 — Story 2.1:** Python telemetrie-collector bouwen in `backend/` voor lokale Toadi API (`:8080`).
- [ ] **Sprint 2 — Story 2.2:** **InfluxDB** opzetten voor opslag van BMS- en sensordata (12V spanning, laadstatus, verbruik).
- [ ] **Sprint 2 — Story 2.3:** **Grafana** dashboard bouwen voor live grafische monitoring en robotbesturing.
- [ ] **Sprint 3 — Story 3.1 (Optioneel):** Eigen **FastAPI + WebSockets** webinterface voor directe besturing (joystick, camera, audio).
- [ ] **Sprint 4 — Story 4.1 & 4.2 (Optioneel):** ESP32-S3 Honden-Pod (snoepjes + ToF-trapbeveiliging) en YOLOv8 `"Zit"`-trainer.

---

## 📝 Architecture Decision Records (ADR)
- **ADR-001 (2026-11-24) — Volledige LAN-isolatie:** Na het faillissement van EEVE in juli 2026 wordt alle WAN/internettoegang van de Toadi op routerniveau geblokkeerd zodat het systeem 100% lokaal draait zonder cloud-timeouts.
- **ADR-002 (2026-11-24) — Draadloze ESP32 uitbreidings-pod:** Optionele extra sensoren en actuatoren worden via een losse ESP32-S3 over Wi-Fi aangestuurd om de Toadi-behuizing en het moederbord intact te houden.
- **ADR-003 (2026-11-26) — Geen directe firmware-flash op carrier MCU:** Inspectie van het carrier board toonde aan dat alle IC-typenummers zijn weggelaserd en de co-processor (vermoedelijk STM32) gesloten is. Alle BMS- (14.8V 5Ah / 74Wh (4S Li-Ion)) en sensordata wordt daarom veilig via de **NVIDIA Jetson Nano** laag uitgelezen richting **InfluxDB & Grafana**.

- **ADR-004 (2026-12-02) — Jetson Nano als Blackbox via `:8080` REST API (`10.42.0.191`):** Omdat SSH/OS-toegang op de productie-Jetson (`eOS`) is dichtgezet en alle hardware- en veiligheidsfuncties (BMS, motordrivers, 4K-camera, noodstop) ongeauthenticeerd via de lokale HTTP REST API (`:8080`) beschikbaar zijn, benaderen we de Jetson Nano als een blackbox-hardwarelaag over een geïsoleerde laptop-hotspot (`10.42.0.191`). Alle eigen software (FastAPI webinterface, hot-swappable RL-runner, InfluxDB en Grafana) draait extern op onze eigen host.
