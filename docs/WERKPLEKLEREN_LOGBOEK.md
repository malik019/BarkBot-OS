# 📓 Werkplekleren Logboek — Malik Bogonluri (Q6)

## Week 1 — Logmoment 1: Dinsdag 24 nov – Woensdag 25 nov 2026
**Focus:** Projectopstart, Architectuurontwerp & Sprint Planning (Story 1.1)

- **Wat heb ik gedaan?** Scope en MVP-doelstellingen van BarkBot OS vastgelegd (EEVE Toadi ombouwen naar lokale indoor rover met InfluxDB & Grafana). Git-repository opgezet met `README.md`, schaalbaar blokdiagram (`BarkBot-OS.svg`), `HANDLEIDING.md`, `SPRINT_LOG.md` en ADR-001/ADR-002.
- **Wat ging goed?** Heldere opdeling in Agile User Stories en een haalbare 2-maanden MVP-focus.
- **Wat zou ik nu anders doen?** Eerst fysieke labels op accu en PCB controleren voordat aannames over spanningen (24V vs. 14,8V) in het eerste diagram worden gezet.
- **Wat heb ik bijgeleerd?** Een cloud-afhankelijk IoT-toestel herarchitectureren naar een 100% lokale LAN-opstelling en keuzes vastleggen via Architecture Decision Records.
- **Wat plan ik de volgende periode?** Fysieke reiniging, demontage van het maaidek, reverse-engineering van het carrier board en eerste boot-test.

---

## Week 1 — Logmoment 2: Donderdag 26 nov – Vrijdag 27 nov 2026
**Focus:** Mechanische Demontage, PCB Reverse-Engineering & Eerste Boot (Story 1.2 & 1.3)

- **Wat heb ik gedaan?** Toadi gereinigd, maaidek en messen gedemonteerd, boven- en onderzijde van carrier PCB (`TPCB0000008 ind: 05B`) geanalyseerd en met 27 foto's gedocumenteerd in `docs/PCB_REVERSE_ENGINEERING.md` op GitHub (`malik019/BarkBot-OS`). Exacte hardware vastgesteld: NVIDIA Jetson Nano P3448, 14.8V 5Ah (74Wh) Li-Ion accu, RJ45 Ethernet, magnetische reed-schakelaar en gesloten STM32 (`U15`) met weggelaserd IC-nummers (ADR-003). Eerste succesvolle boot uitgevoerd (`MAC 48:b0:2d:67:ad:33`) en projectpresentatie voorbereid.
- **Wat ging goed?** Ondanks weggelaserd chipnummers toch de volledige componenten- en voedingsstructuur kunnen herleiden, én de robot startte direct op na hermontage.
- **Wat zou ik nu anders doen?** Direct rekening houden met de magnetische dekselsensor (reed-switch) en de robot tijdens netwerktests op externe voeding houden tegen auto-sleep.
- **Wat heb ik bijgeleerd?** Hardware reverse-engineering op PCB-niveau (BLDC MOSFET-bruggen, buck-converters, R005 shunt, reed-switch, J50 UART) en veilige abstractie via de Jetson-laag.
- **Wat plan ik de volgende periode?** Live `:8080` API en BMS-telemetrie uitlezen over het lokale netwerk (`192.168.129.33`), InfluxDB & Grafana opzetten (Sprint 2) en daarna onze eigen webinterface/RL-koppeling bouwen.

---

## 📌 Conceptnotities voor Logmoment 3 (Morgen — Dinsdag 1 dec 2026)
- **Hardware-ontdekking (Geen ESP32):** We dachten vooraf dat er een ESP32 op het bord zat en kenden de exacte configuratie niet. Door het carrier board (`TPCB0000008`) te demonteren konden we de PCB bestuderen en de schakelingen herleiden (NVIDIA Jetson Nano P3448, gesloten STM32 `U15`, BLDC-drivers, buck-converters, `R005` shunt en magnetische reed-schakelaar).
- **Ontbrekend laadsysteem:** Er is **geen origineel laadstation** aanwezig bij deze Toadi. Na succesvol testen op een 14,8V labvoeding moeten we dus zelf een veilig **4S Li-Ion laadsysteem (16,8V max)** voorzien.
- **MVP Doelstelling:** De robot stabiel in werking krijgen (voeding + laadoplossing + lokale `:8080` API-koppeling) en een **eigen webinterface** voorzien voor besturing en live monitoring.
