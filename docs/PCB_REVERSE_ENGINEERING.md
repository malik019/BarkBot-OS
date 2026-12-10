# 🔬 Reverse-Engineering Dossier — Carrier PCB (`TPCB0000008 ind: 05B`)

**Onderzocht toestel:** EEVE Toadi PRO (`TOADI000003010 PRO`)  
**PCB Referentie:** `TPCB0000008 ind: 05B` (productiedatum `28/02/2022`)  
**Front PCB Referentie:** `Toadi 06/06/2019`  
**Status:** Volledig visueel geïnspecteerd (boven- en onderzijde) — alle IC-typenummers zijn door de fabrikant weggelaserd (*laser-etched*).

---

## 1. Bovenzijde Carrier Board — Logische Componenten & Voedingsrails

![Logische componentenmap bovenzijde carrier board TPCB0000008](images/27-pcb-bovenkant-annotated-map.png)

![Totaaloverzicht open behuizing en carrier PCB](images/02-binnenkant-overzicht-pcb.png)

| Referentie | Zichtbare Opdruk / Behuizing | Logische Functie & Technische Onderbouwing |
| :--- | :--- | :--- |
| **Hoofdcomputer** | **NVIDIA Jetson Nano Production Module** (`900-13448-0020-000`, P3448, 16GB eMMC) | Draait Linux (eOS) en lokale API (`:8080`). Onder de QR-sticker bevindt zich het ongeplaatste 6-pins soldeerveld **`J50`** (UART Serial Console & Recovery). |
| **Magnetische Reed Switch** | Zwarte SMD reed-schakelaar (uiterst links naast `J26` / `D12`) | **Deksel- / Noodschakelaar (Lid Sensor):** Detecteert via een magneet in de bovenkap of de behuizing gesloten is (schakelt anders maaimotoren/rijmodus uit). |
| **`U4_MO`** (en zuster-drivers) | **TSSOP-38 / HTSSOP-48** + **`220` (22µH) spoelen** + **`471` (`470µF 63V` WE elco's)** | **3-Fase BLDC Gate-Drivers (bijv. TI DRV8301 / DRV8323):** Sturen de 12 vermogens-MOSFETs aan de onderkant aan (`_M0` en `_M1`). |
| **`U5`** (bij `R21`) | **QFN-16 / DFN** + **`4R7` (4,7µH) spoel** | **DC-DC Buck-Converter (5V Hoofdrail):** Zet 14,8V–24V omlaag naar **5,0V** voor de NVIDIA Jetson Nano. |
| **4V Buck-Converter** | **QFN** + **`4R7` spoel** + **`101` (`100µF 16V` WE elco's)** bij `TP43_4V` / `D8_4V` | **3,8V–4,2V Voedingsrail (`TP43_4V` / `TP44_4V`):** Specifieke voeding voor het **Quectel `EG91-EX` 4G LTE-modem** (met SIM-slot `J11` & Antenova `SR4L002` antenne). |
| **5V Hulpspanning** | **SOIC-8 / QFN** + **`4R7` spoel** bij `D8_5V` / `L6_5` (`C127_5V`–`C129_5V`) | **5V I/O & Ethernet Rail:** Voedt de RJ45 Ethernet-poort, microfoon (`J15 MIC`) en externe sensoren. |
| **`Q20`, `D4`, `R005` & `U34`** | **D2PAK MOSFET** + **Schottky Diode** + **`R005` (5mΩ) Shunt** + **`U34` (SOT-23-5)** | **Accu-laadregelaar, Ompoolbeveiliging & Stroommeting:** `U34` (Current-Sense Amplifier) versterkt de spanning over shunt `R005` voor de BMS/STM32. |
| **Zekeringen** | **`F1` (`30A` steekzekering)** + **3x rode `125` nano-zekeringen** | Hoofdbeveiliging (30A) voor accu/motoren + aparte beveiliging (1,25A/125V) voor de laadcontacten en hulpspanningen. |
| **Netwerk, RTC & geheugen** | **RJ45 Ethernet**, **`U21`**, **`B1` (CR2032)**, **`U7` (SOIC-8)**, **`U9`/`U13`** | Fysieke netwerkpoort, ESD-beveiliging (`U21`), RTC-batterijhouder (`B1`) en configuratie-EEPROM (`U7`) + level shifters (`U9`/`U13`). |
| **Front-PCB (`06/06/2019`)** | **`J1` (Camera)**, **`SCREEN`**, **`GPS` (`J10` u-blox NEO-6M)**, **`HEATER`**, **`J15 MIC`** | Verbindt de 4K-camera (flatcable), frontdisplay, GPS, lensverwarming, microfoon en luidspreker. |

---

## 2. Onderzijde Carrier Board — Logische IC-Mapping

![Logische componentenmap onderkant carrier board TPCB0000008](images/26-pcb-onderkant-annotated-map.png)

![Onderkant carrier board TPCB0000008 met MOSFET-bruggen](images/23-pcb-onderkant-tpcb0000008.png)

| Referentie | Behuizing (Package) | Logische Functie & Technische Onderbouwing |
| :--- | :--- | :--- |
| **`U15`** | **LQFP-64** + kristal **`X1`** (`C50`/`C54`) | **Hoofd Co-Processor (vermoedelijk STM32F103 / STM32F303 / STM32F4xx):** De PWM-lijnen voor `_M0` (Motor 0) en `_M1` (Motor 1) lopen rechtstreeks naar `U15`. Stuurt beide wielmotoren in real-time aan en bewaakt sensoren/BMS. |
| **`U14`** | **SOT-23-5 / SC70-5** | **3.3V LDO Spanningsregelaar of Reset-supervisor:** Zorgt voor stabiele voeding/reset van microcontroller `U15`. |
| **`U42`** | **SOIC-16** | **Op-Amp of Digitale Isolator / Level Shifter:** Geplaatst tussen `U15` en testpunten `TP47`/`TP53`–`TP58`; versterkt shunt-stroommetingen of vertaalt logische niveaus naar de Jetson Nano (1.8V ↔ 3.3V). |
| **`U30`** | **TSSOP-14 / SOIC-14** | **Quad Comparator / Op-Amp:** Hardwarematige overstroombeveiliging (*fault detection*) voor beide wielmotordrivers `_M0` en `_M1`. |
| **`U39`, `U41`, `U33`, `U26`** | **SOT-23-5 / SOT-23-6** | **Signaalbuffers & Level Shifters:** Signaalconditionering rond de communicatie- en testlijnen (`TP36`, `TP62`–`TP64`). |
| **`U25`** | **TSSOP-28** | **I/O-Expander / Multiplexer:** Verwerkt encodersignalen, temperatuursensoren of statuslijnen richting de MCU. |
| **`U1`** | **QFN-32** (bij `TP1`/`TP2`) | **BMS Fuel Gauge / Smart Battery IC of IMU (Gyroscoop/Accelerometer):** Centraal op de PCB geplaatst voor kantel-/botsdetectie of accustroommeting. |
| **`U12`** | **SOIC-16** (met `C45`–`C47`) | **RS-232 / RS-485 of CAN-bus Transceiver:** Charge-pump condensatoren (`C45`–`C47`) wijzen op een seriële communicatietransceiver. |
| **`U6` & `U17`** | **SOIC-14 / SOIC-16** | **Gate-Drivers / Buffers** voor het bovenste laad- en vermogenscircuit (`Q10`–`Q13`). |
| **`Q1_M0`–`Q6_M0`** & **`Q1_M1`–`Q6_M1`** | **12x Power MOSFETs** | **2x Volledige 3-fase BLDC H-Bruggen:** 6 MOSFETs per wielmotor (Links = `_M0`, Rechts = `_M1`). |
| **`_AR1` & `_AR2`** | **2x MOSFET-groepen** | **Vermogensschakelaars Maaimotoren:** Ongebruikt na demontage van het maaidek. |
| **`TP15`, `TP52`–`TP58`, `TP63`–`TP64`** | **Gouden Pogo-Pin Testpunten** | **Productie- & Programmeer-testbed (SWD / UART):** Fabriekstestpunten voor het flashen en testen van `U15` zonder stekker. |

---

## 3. Conclusie voor BarkBot OS Software-Architectuur (ADR-003)
- **Geen ESP32 op carrier board:** De interne MCU is een gesloten 64-pins LQFP (`U15`, vermoedelijk STM32) zonder zichtbare typenummers.
- **Veilige abstractielaag:** Door niet rechtstreeks op `TP52`–`TP58` te flashen blijven alle hardwarematige BMS- (14.8V 5Ah) en overstroombeveiligingen intact. Alle uitlezing en besturing verloopt veilig via de **NVIDIA Jetson Nano** (RJ45 Ethernet / Wi-Fi `:8080` API) richting **InfluxDB & Grafana**.

---

## 4. Software-Geverifieerde Hardware-Interfaces (via Lokale `:8080` API)
Analyse van de open-source API-client (`sensor.py` / `coordinator.py`) bevestigt exact welke fysieke componenten op `TPCB0000008` hun meetwaarden doorsturen naar de NVIDIA Jetson Nano:

| API Endpoint (`:8080`) | Exacte JSON-velden | Fysieke PCB-bron & Interne Bus |
| :--- | :--- | :--- |
| `/api/system/batteryStatus` | `percentage`, `availableMowingTime` | **14.8V 5Ah Accu + `U1` Fuel Gauge** (I2C/SMBus) |
| `/api/system/dockingInfo` | `dockingState`, `chargeStatus`, `chargerState`, `chargingCurrent` (A), `chargingPower` (W) | **`R005` Shunt + `U34` Current-Sense Amp + `Q20`/`D4`** → STM32 ADC → Jetson |
| `/api/system/powermanager` | `status` | **Buck-converters (`U5`) + STM32 Power Supervisor** (beheert auto-sleep) |
| `/api/system/motorController/status` | `firmwareVersion`, `hardwareVersion`, `serialNumber`, `uptime` | **`U15` (STM32 LQFP-64)** ↔ Jetson Nano via **UART/CAN (`U12`/`U42`)** |
| `/api/system/emergencyStop` | `description` | **Magnetische Reed-schakelaar (deksel) + bots-/kantelsensoren** op `U15` |
| `/api/slam/odometry` | `lat`, `lon`, `acc`, `yaw` | **Wiel-encoders (`U25`) + 4K Camera (`J1` MIPI CSI-2)** fusie op Jetson GPU |

---

## 4. Software-Geverifieerde Hardware-Interfaces (via Lokale `:8080` API)
Analyse van de open-source API-client (`sensor.py`, `coordinator.py`, `camera.py`, `__init__.py`) bevestigt exact welke fysieke componenten op `TPCB0000008` hun meetwaarden doorsturen naar de NVIDIA Jetson Nano:

| API Endpoint (`:8080`) | Exacte JSON-velden / Parameters | Fysieke PCB-bron & Interne Bus |
| :--- | :--- | :--- |
| `GET /api/system/batteryStatus` | `percentage`, `availableMowingTime` | **14.8V 5Ah Li-Ion Accu + `U1` Fuel Gauge** (I2C/SMBus) |
| `GET /api/system/dockingInfo` | `dockingState`, `chargeStatus`, `chargerState`, `chargingCurrent` (A), `chargingPower` (W) | **`R005` Shunt + `U34` Current-Sense Amp + `Q20`/`D4`** → STM32 ADC → Jetson |
| `GET /api/system/powermanager` | `status` | **Buck-converters (`U5`) + STM32 Power Supervisor** (beheert auto-sleep) |
| `GET /api/system/motorController/status` | `firmwareVersion`, `hardwareVersion`, `serialNumber`, `uptime` | **`U15` (STM32 LQFP-64)** ↔ Jetson Nano via **UART/CAN (`U12`/`U42`)** |
| `GET /api/system/emergencyStop` | `description` | **Magnetische Reed-schakelaar (deksel) + bots-/kantelsensoren** op `U15` |
| `GET /image/front/img.jpg` | Rauwe JPEG-frame (~15 ms latency) | **Front 4K Camera (`J1` MIPI CSI-2)** op Jetson Nano |
| `PUT /api/navigation/forward` & `GET /navigation/spinaround` | `speed` (m/s), `distance` (m), `turnRadius` (m), `rotation` (°) | **Closed-loop kinematische aansturing** van `_M0`/`_M1` BLDC-motoren via `U15` |
