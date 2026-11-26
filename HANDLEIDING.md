# 🐾 BarkBot OS — Stapsgewijze Bouw- & Reverse-Engineering Handleiding

**Hardware:** EEVE Toadi PRO (`TOADI000003010 PRO`, carrier PCB `TPCB0000008 ind: 05B`)  
**Doelgroep:** Eigenaars en onderzoekers die een EEVE Toadi / Willow willen ombouwen tot een lokaal bestuurde indoor rover met InfluxDB/Grafana BMS-monitoring.

---

## Benodigdheden (Stuklijst)
* EEVE Toadi / Willow robotmaaier + 24V laadstation
* Torx- en inbusschroevendraaiers + multimeter
* Vlakke kunststof of aluminium afdekplaat (ter vervanging van het maaidek)
* *(Optioneel)* Netwerkkabel (RJ45) voor directe verbinding tijdens testen
* *(Optioneel — Sprint 4)* ESP32-S3 + 10.000mAh powerbank + MG996R servo + 2x VL53L0X ToF-sensoren

---

## Fase 1: Schoonmaak & Mechanische Demontage (Story 1.2 & 1.3)
1. **Droge schoonmaak:** Verwijder opgedroogd gras, aarde en stof rond de wielen en behuizing met een droge borstel en doek.
2. **Laadcontacten & cameralens reinigen:** Maak de laadcontacten op de robot en het laadstation schoon en reinig de voorste 4K-camera met een microvezeldoek.
3. **Maaidek demonteren:** Schroef het maaidek en de 4 messen los voor binnengebruik.

![Buitenkant Toadi PRO vóór schoonmaak](images/01-buitenkant-voor-schoonmaak.png)

![Serienummer binnenwand TOADI000003010 PRO](images/19-serienummer-toadi-pro.png)

---

## Fase 2: Interne Hardware & Reverse-Engineering

### 2.1 Totaaloverzicht & Hoofdcomputer (NVIDIA Jetson Nano)
Onder de bovenkap bevindt zich het groene carrier board (`TPCB0000008`, productiedatum `28/02/2022`) met een zwart aluminium koelblok waaronder een **NVIDIA Jetson Nano Production Module (`900-13448-0020-000`, P3448 16GB eMMC)** zit. Direct onder de QR-sticker van de Jetson bevindt zich het ongeplaatste 6-pins soldeerveld **`J50`** (UART Serial Console & Recovery).

![Totaaloverzicht open behuizing en carrier PCB](images/02-binnenkant-overzicht-pcb.png)

![NVIDIA Jetson Nano P3448 module](images/17-nvidia-jetson-nano-module.png)

![Detail Jetson serial en J50 UART/Recovery header](images/18-jetson-j50-uart-debug-header.png)

### 2.2 Accupakket (14.8V 5Ah / 74Wh) & Laadcircuit
Hoewel de externe adapter **24V DC** levert, blijkt uit het etiket op het blauwe Li-Ion accupakket (productiedatum `15-01-2022`) dat het interne systeem draait op **14,8V nominaal / 16,8V max (`5Ah` / `74Wh`)**. Op het carrier board zitten een **30A steekzekering**, een `R005` (5 mΩ) stroommeet-shunt (`Q20` MOSFET / `D4` diode) en `4R7` buck-converters.

![Blauw Li-Ion accupakket en BMS-kabels](images/03-batterij-bms-kabels.png)

![Acculabel 14.8V 5Ah en 16.8V laadspanning](images/20-batterij-label-14v8-5ah.png)

![Acculabel 74Wh en productiedatum 15-01-2022](images/21-batterij-label-74wh-mfd.png)

![Zware power-bekabeling naar het carrier board](images/22-bekabeling-power-connectoren.png)

![Hoofdkabelboom en 30A steekzekering](images/12-hoofdkabelboom-30a-zekering.png)

![Groene power-klemmen, 30A zekering en buck-converters](images/13-power-terminal-buck-converters.png)

![Laad- en stroommeetcircuit met R005 shunt en P6 header](images/09-laadcircuit-shunt-r005.png)

### 2.3 Aandrijving & Gesloten STM32 Co-Processor
Aan de onderkant van het carrier board (`TPCB0000008 ind: 05B`) zit een 64-pins LQFP-microcontroller (**`U15`** met extern kristal **`X1`**, vermoedelijk een **STM32**) die fungeert als real-time co-processor. Alle IC-typenummers zijn door de fabrikant weggelaserd. Links op de onderzijde zitten de drie-fase MOSFET-bruggen (`_M0` en `_M1`) voor de wielmotoren, en bovenop de bijbehorende `470µF 63V` elco's en BLDC-drivers (`U4_MO`). Daarnaast is een NEMA 17 stappenmotor aanwezig voor de maaihoogte-verstelling.

![Onderkant carrier board TPCB0000008 met MOSFET-bruggen](images/23-pcb-onderkant-tpcb0000008.png)

![Detail U15 (vermoedelijke STM32) en kristal X1](images/24-stm32-u15-kristal-detail.png)

![Motordriver-condensatoren 470uF 63V en PCB-datum 28/02/2022](images/10-motordriver-condensatoren.png)

![Weggelaserde BLDC-driver IC U4_MO en 220 spoel](images/11-bldc-driver-ic-weggelaserd.png)

![Detail weggelaserd SMD-IC's en testpunten TP30-TP66](images/15-jetson-carrier-ic-detail.png)

![NEMA 17 stappenmotor voor maaihoogte](images/04-stappenmotor-maaihoogte.png)

### 2.4 Netwerk, Communicatie, Camera & Audio
Rechts naast het Jetson-koelblok beschikt het carrier board over een **fysieke RJ45 Ethernet-poort** en een CR2032 RTC-batterijhouder (`B1`). Daarnaast zijn een **Quectel EG91-EX 4G LTE-modem** (met SIM-slot en Antenova `SR4L002` antenne), een **u-blox NEO-6M GPS-module**, een interne luidspreker (`J15 MIC`) en een front-PCB (`06/06/2019`) met aansluitingen voor camera, `SCREEN`, `GPS` en `HEATER` aanwezig.

![RJ45 Ethernet-poort, CR2032 houder en microfoon-aansluiting](images/14-ethernet-poort-rtc-batterij.png)

![Quectel EG91-EX LTE-modem, SIM-slot en voeding](images/05-lte-modem-sim-voeding.png)

![Detail Antenova SR4L002 LTE-antenne](images/16-antenova-lte-antenne-detail.png)

![30A zekering en camera flatcable](images/06-zekering-30a-flatcable.png)

![u-blox GPS-module en interne luidspreker](images/07-gps-module-luidspreker.png)

![Front-PCB met camera, SCREEN, GPS en HEATER aansluitingen](images/08-front-pcb-camera-screen.png)

---

## Fase 3: Eerste Power-Up & Netwerk Verificatie (Story 1.4)
Na hermontage en inschakeling start de Jetson Nano succesvol op en toont het frontdisplay de status (`Offline Unknown`), het serienummer (`TOADI000003010`) en het NVIDIA-netwerk MAC-adres (`48:b0:2d:67:ad:33`).

![Werkende boot op frontdisplay met serienummer en MAC-adres](images/25-eerste-boot-scherm-mac.png)
