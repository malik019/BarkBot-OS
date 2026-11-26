# 🗓️ BarkBot OS — Volledige Agile Sprint Planning

## 🏃 Sprint 1: Schoonmaak, Hardware Check & Netwerk Isolatie
- [x] **Story 1.1 (24-11-2026):** Hardware-architectuur, schaalbaar blokdiagram (`docs/BarkBot-OS.svg`) en documentatiestructuur opzetten.
- [x] **Story 1.2a (26-11-2026):** Droge schoonmaak behuizing, wielen en onderzijde.
- [x] **Story 1.2b (26-11-2026):** Laadcontacten en 4K cameralens reinigen.
- [x] **Story 1.2c (26-11-2026):** EEVE-adapterspanning gecontroleerd (`24V DC`), interne accu uitgelezen (`14.8V 5Ah / 74Wh`, max `16.8V`) en eerste succesvolle boot uitgevoerd!
- [x] **Story 1.3 (26-11-2026):** Maaidek/messen gedemonteerd, carrier PCB (`TPCB0000008`) volledig gefotografeerd en gedocumenteerd (25 foto's in `docs/images/`).
- [ ] **Story 1.4 (Volgende sessie):** Verbinden met thuisnetwerk (via Wi-Fi of RJ45 Ethernet), vast LAN-IP instellen, internettoegang blokkeren en `:8080` API + BMS-waarden testen.

## 🏃 Sprint 2: Kernopdracht — Data-opslag & Grafische Webinterface (InfluxDB & Grafana)
- [ ] **Story 2.1:** Python telemetrie-collector script bouwen in `backend/` dat waarden ophaalt van de lokale Toadi API (`:8080`).
- [ ] **Story 2.2:** InfluxDB opzetten en robot/BMS-data (`14.8V` accuspanning, laadstatus, verbruik, status) wegschrijven als tijdreeksdata.
- [ ] **Story 2.3:** Grafana dashboard bouwen voor live grafische monitoring en basisbesturing van de robot.

## 🏃 Sprint 3: Optionele Uitbreiding — Custom Webinterface (FastAPI + WebSockets)
- [ ] **Story 3.1 (Optioneel):** Eigen FastAPI + WebSockets webinterface voor directe besturing met lage vertraging (joystick, live camera, audio).

## 🏃 Sprint 4: Optionele Uitbreiding — Honden-Pod & AI Trainer
- [ ] **Story 4.1 (Optioneel):** ESP32-S3 Honden-Pod (snoepjesdispenser + ToF-trapbeveiliging).
- [ ] **Story 4.2 (Optioneel):** YOLOv8 hondendetectie en automatische `"Zit"`-trainer op de Jetson GPU.

---

## 📊 Geverifieerde Hardware & Netwerk Gegevens
- **Model & Serienummer:** `TOADI000003010 PRO`
- **Carrier PCB:** `TPCB0000008 ind: 05B` (datum `28/02/2022`)
- **Hoofdcomputer:** NVIDIA Jetson Nano P3448 (`900-13448-0020-000`, 16GB eMMC)
- **Co-Processor:** Vermoedelijk STM32 (`U15`, LQFP-64 + `X1` kristal, IC-markeringen weggelaserd)
- **EEVE Adapter Output:** `24V DC`
- **Interne Li-Ion Accu:** `14.8V 5Ah` (`74Wh`, laadspanning `16.8V`, max `5A`, MFD `15-01-2022`)
- **Netwerk MAC-adres (Jetson):** `48:b0:2d:67:ad:33` (RJ45 Ethernet + Wi-Fi)
- **Toadi Vast LAN IP:** `192.168.1.XXX` *(in te vullen bij Story 1.4)*
