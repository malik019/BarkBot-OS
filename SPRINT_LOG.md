# 🏃 Agile Sprint Log — BarkBot OS

**Project:** BarkBot OS (EEVE Toadi PRO ombouw naar lokale indoor rover)  
**Team:** Malik Bogonluri & Stagepartner  
**Laatste update:** Zondag 20 december 2026  

---

## ✅ Sprint 1: Hardware Audit, Reverse-Engineering & Lokale API-Verificatie (Afgerond)
**Periode:** Week 1 – Week 2 (24 nov – 5 dec 2026)  
**Doel:** Hardware veilig maken voor binnengebruik, carrier board (`TPCB0000008`) analyseren, blackbox-architectuur vastleggen en live communicatie met de lokale `:8080` REST API tot stand brengen.

| Story | Beschrijving | Status | Bewijs / Resultaat |
| :--- | :--- | :--- | :--- |
| **Story 1.1** | Projectopstart, Git-structuur, blokdiagram (`BarkBot-OS.svg`) & ADR-001/002 opzetten | ✅ **Done** | `README.md`, `HANDLEIDING.md`, `docs/BarkBot-OS.svg` |
| **Story 1.2** | Fysieke reiniging & mechanische demontage maaidek/messen voor veilig binnengebruik | ✅ **Done** | Maaidek verwijderd; veiligheidscheck uitgevoerd |
| **Story 1.3** | Demontage carrier board (`TPCB0000008 ind: 05B`), PCB reverse-engineering & eerste boot | ✅ **Done** | 27 foto's + componentenmap in `docs/PCB_REVERSE_ENGINEERING.md` (ADR-003) |
| **Story 1.4** | Lokale `:8080` API reverse-engineeren, externe 14,8V voeding + laptop-hotspot (`10.42.0.191`) opzetten & camera/interface verifiëren | ✅ **Done** | Verbonden via `http://10.42.0.191:8080`, live 4K-camera (`/image/front/img.jpg`) & interface getest (ADR-004) |

### Belangrijkste Bevindingen Sprint 1
- **Hardware:** NVIDIA Jetson Nano P3448 (`16GB eMMC`) + gesloten STM32 (`U15` co-processor) + 3-fase BLDC MOSFET-bruggen + 14,8V 5Ah (4S Li-Ion) accupakket.
- **Geen Laadstation:** Origineel laadstation ontbreekt; robot succesvol gewekt via externe **14,8V DC labvoeding** en benaderd via eigen **laptop-hotspot (`10.42.0.191`)**.
- **Blackbox API (`ADR-004`):** Alle sensoren, BMS-data (`/api/system/batteryStatus`, `/api/system/dockingInfo`), 4K-camera (`/image/front/img.jpg`) en besturing (`/api/navigation/...`) draaien ongeauthenticeerd over poort `:8080`.

---

## 🚀 Sprint 2: Laadoplossing, Eigen Webinterface & Telemetrie MVP (Actief)
**Periode:** Week 3 – Week 4 (vanaf maandag 7 december 2026)  
**Doel:** Stabiel 4S Li-Ion laad-/voedingssysteem voorzien, eigen Fastify/Svelte webinterface uitbouwen (live camera, besturing, companion-functies & *Follow a Person*), fysieke ESP32-joystickbesturing toevoegen en BMS-telemetrie loggen in InfluxDB + Grafana.

| Story | Beschrijving | Status | Acceptatiecriteria |
| :--- | :--- | :--- | :--- |
| **Story 2.1** | Veilig 4S Li-Ion laadsysteem (16,8V CC/CV) / externe voedingsaansluiting voorzien | 🟡 **To Do** | Robot kan veilig opladen en stabiel draaien zonder labvoeding |
| **Story 2.2** | Docker-opstelling (`docker-compose.yml` met InfluxDB v2 & Grafana) + Python BMS collector (`backend/collector.py`) | 🟡 **To Do** | InfluxDB v2 & Grafana draaien in Docker en tonen live BMS-telemetrie van `10.42.0.191:8080` |
| **Story 2.3** | Eigen Webinterface (`willow-mobile-ui`: Fastify relay + Svelte UI) met besturing, dog-tricks, expressies & geluid (`R2D2.wav` + `masterVolume`) | ✅ **Done** | Companion-UI (`willow-mobile-ui/`) tegen `10.42.0.191:8080` (`forward`, `backwards`, `spinaround`, `stop`, `showEmotion`, `sound/play`, `sound/stop`, `masterVolume`) |
| **Story 2.4** | Interactieve *Follow a Person* workflow (UI-knoppen, `followStep` relay, WebSocket `/events/follow` check & camera motion-fallback) | 🟠 **In Progress** | `Look for Person`/`Follow Person`/`Stop Follow` knoppen in `willow-mobile-ui`, `tracker/follow_person.py` live getest met bewegingsfallback; netwerk-switch (`OpenHotspot` / `mnet-home`) opgeschoond |
| **Story 2.5** | Fysieke ESP32-joystickbesturing (joystickmodule op ESP32 gekoppeld aan Toadi via relay `:3001` of directe `:8080` API) | ✅ **Done** | ESP32 (`10.42.0.119`) stuurt `manualDrive(true)`, `moveForward`, `moveBackward`, `spin`, en `stop` live aan via `10.42.0.1:3001/api/act` (spin-API op `:8080` nog na te lopen voor links/rechts) |

---

## 📋 Sprint 3: Reinforcement Learning, Uitbreidingen & Sim-to-Real Testing (Backlog)
| Story | Beschrijving | Status | Acceptatiecriteria |
| :--- | :--- | :--- | :--- |
| **Story 3.1** | Hot-swappable RL Policy Runner (`backend/rl_runner.py` voor `.onnx`/`.pt` modellen) integreren in Web-UI | 🟡 **To Do** | Dropdown in webinterface om live te wisselen tussen Handmatig, Dog-gedrag en RL-modellen |
| **Story 3.2** | *Sim-to-Real* RL-beleid testen op de fysieke Toadi met observatie- en actieruimte gelijk aan simulatie | 🟡 **To Do** | RL-model stuurt fysieke rover veilig en reproduceerbaar aan op `:8080` |
| **Story 3.3** | *(Optioneel)* Extra ESP32-S3 + servo/ToF-sensoren toevoegen voor interactieve "dog"-expressies | 🟡 **To Do** | Externe hardware gekoppeld en aanstuurbaar via de UI |
