# 🔬 Reverse-Engineering Dossier — Carrier PCB (`TPCB0000008 ind: 05B`)

**Onderzocht toestel:** EEVE Toadi PRO (`TOADI000003010 PRO`)  
**PCB Referentie:** `TPCB0000008 ind: 05B` (productiedatum `28/02/2022`)  
**Front PCB Referentie:** `Toadi 06/06/2019`  
**Status:** Volledig visueel geïnspecteerd (boven- en onderzijde) — alle IC-typenummers zijn door de fabrikant weggelaserd (*laser-etched*).

---

## 1. Bovenzijde Carrier Board & Modules

![Totaaloverzicht open behuizing en carrier PCB](images/02-binnenkant-overzicht-pcb.png)

| Subsysteem / Ref | Identificatie | Functie & Waarnemingen |
| :--- | :--- | :--- |
| **Hoofdcomputer** | **NVIDIA Jetson Nano Production Module** (`900-13448-0020-000`, P3448, 16GB eMMC) | Draait Linux (eOS) en lokale API (`:8080`). Onder de QR-sticker bevindt zich het ongeplaatste 6-pins soldeerveld **`J50`** (UART Serial Console & Recovery). |
| **Netwerk & RTC** | **RJ45 Ethernet-poort** + **`B1`** (CR2032 houder) | Fysieke netwerkaansluiting direct naast het Jetson-koelblok + knoopcel voor de Real-Time Clock. |
| **4G LTE-modem** | **Quectel `EG91-EX`** + **`J11`** (SIM) + **Antenova `SR4L002`** | Mobiele dataverbinding (ongebruikt in onze LAN-only opstelling). |
| **GPS-ontvanger** | **u-blox `GY-NEO6MV2`** | Buitennavigatie (ongebruikt binnenshuis). |
| **Voeding & Beveiliging** | **`F1` (`30A` steekzekering)**, **`R005` (5mΩ shunt)**, **`Q20`**, **`D4`**, **`4R7` spoelen** | Hoofdbeveiliging (30A), stroommeting voor accubeheer en DC-DC buck-converters (24V ingang → 14.8V laadspanning / 5V / 3.3V). |
| **BLDC Gate-Drivers** | **`U4_MO`** + **`220` (22µH) spoelen** + **`470µF 63V` elco's** | Hoogvermogen aansturing van de borstelloze wiel- en maaimotoren. |
| **Front-PCB (`06/06/2019`)** | Connectoren **`J1` (Camera)**, **`SCREEN`**, **`GPS` (`J10`)**, **`HEATER`**, **`J15 MIC`** | Verbindt de 4K-camera (flatcable), frontdisplay, lensverwarming, microfoon en luidspreker. |

---

## 2. Onderzijde Carrier Board — Logische IC-Mapping

Omdat de opdruk op de chips is weggelaserd, zijn de componenten geïdentificeerd op basis van **behuizing (package), silkscreen-labels (`_M0`, `_M1`, `_AR1`, `_AR2`) en omliggende componenten**:

![Logische componentenmap onderkant carrier board TPCB0000008](images/26-pcb-onderkant-annotated-map.png)

![Onderkant carrier board TPCB0000008 met MOSFET-bruggen](images/23-pcb-onderkant-tpcb0000008.png)

![Detail U15 (vermoedelijke STM32) en kristal X1](images/24-stm32-u15-kristal-detail.png)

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
