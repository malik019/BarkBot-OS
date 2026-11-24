# 🐾 BarkBot OS — Stapsgewijze Bouwhandleiding

**Doelgroep:** Eigenaars van een EEVE Toadi / Willow die hun robotmaaier willen ombouwen tot een indoor AI-hondenvriend en trainer.

---

## Benodigdheden (Stuklijst)
* EEVE Toadi / Willow robotmaaier + laadstation
* ESP32-S3 ontwikkelbordje + 10.000mAh USB powerbank
* MG996R servo + 3D-geprinte snoepjesautomaat
* 2x VL53L0X ToF afstandssensoren (trapbeveiliging)
* WS2812B NeoPixel RGB LED-strip
* Kunststof/aluminium afdekplaat + rubberen wieltape

---

## Fase 1: Mechanische Voorbereiding (Story 1.2)
*(Wordt ingevuld zodra het maaidek is gedemonteerd)*

## Fase 2: Netwerk Isolatie & API-test (Story 1.3)
*(Wordt ingevuld zodra het vaste LAN-IP en de `:8080` API zijn getest)*

## Fase 0: Hardware Bring-Up & Spanningscontrole (Story 1.0)
1. **Veiligheid eerst:** Plaats de Toadi op een verhoging (krat of blok) zodat beide aandrijfwielen vrij van de grond hangen.
2. **Adapter & Laadstation meten:** Noteer de exacte uitgangsspanning op het label van de EEVE-adapter en meet de laadcontacten met een multimeter (~24V–29.4V DC, of ~3V–5V detectiespanning zonder robot).
3. **Opstarten:** Zet de Toadi op het laadstation (wacht bij langdurige stilstand 15–30 min tot de BMS vrijgeeft) en controleer binnen 60–90 seconden:
   * Front display licht op
   * Opstartgeluid of zacht ventilatorgeluid hoorbaar
   * Rode gloed van IR-LED's rond de cameralens in het donker
4. **Netwerkcheck:** Zoek het IP-adres op je router of via `nmap -p 8080,22,80 --open 192.168.1.0/24` en test `curl -v http://<TOADI-IP>:8080/`.
