# 📓 Werkplekleren Logboek — Malik Bogonluri (Q6)

## Week 1 — Logmoment 1: Dinsdag 24 nov – Woensdag 25 nov 2026
**Focus:** Projectopstart, Architectuurontwerp & Sprint Planning (Story 1.1)

- **Wat heb ik gedaan?** Scope en doelstellingen van BarkBot OS vastgelegd (EEVE Toadi ombouwen naar lokale indoor rover). Git-repository opgezet met `README.md`, schaalbaar blokdiagram (`BarkBot-OS.svg`), `HANDLEIDING.md`, `SPRINT_LOG.md` en ADR-001/ADR-002.
- **Wat ging goed?** Heldere opdeling in Agile User Stories en een haalbare 2-maanden MVP-focus.
- **Wat zou ik nu anders doen?** Eerst fysieke labels op accu en PCB controleren voordat aannames over spanningen (24V vs. 14,8V) in het eerste diagram worden gezet.
- **Wat heb ik bijgeleerd?** Een cloud-afhankelijk IoT-toestel herarchitectureren naar een 100% lokale LAN-opstelling en keuzes vastleggen via Architecture Decision Records.
- **Wat plan ik de volgende periode?** Fysieke reiniging, demontage van het maaidek, reverse-engineering van het carrier board en eerste boot-test.

---

## Week 1 — Logmoment 2: Donderdag 26 nov – Vrijdag 27 nov 2026
**Focus:** Demontage Carrier Board, PCB Reverse-Engineering & Vaststellen Laadsysteem/MVP

- **Wat heb ik gedaan?** De Toadi gereinigd, het maaidek gedemonteerd en het volledige carrier board (`TPCB0000008 ind: 05B`) gedemonteerd om de printplaat aan boven- en onderzijde te bestuderen. Alle schakelingen en componenten in kaart gebracht en met 27 foto's gedocumenteerd in `docs/PCB_REVERSE_ENGINEERING.md` op GitHub (`malik019/BarkBot-OS`). Eerste succesvolle boot uitgevoerd (`MAC 48:b0:2d:67:ad:33`) en vastgesteld dat er geen laadstation aanwezig is bij dit toestel.
- **Wat ging goed?** Hoewel we vooraf dachten dat er een ESP32 in zat en nog niet wisten welke exacte hardware en configuratie aanwezig was, konden we door het carrier board te demonteren de PCB bestuderen en de echte schakelingen herleiden (NVIDIA Jetson Nano, gesloten STM32 `U15`, 3-fase BLDC MOSFET-bruggen, buck-converters en magnetische reed-schakelaar). Bovendien startte de robot direct op.
- **Wat zou ik nu anders doen?** Bij het testen met geopende kap direct rekening houden met de magnetische reed-schakelaar (dekselsensor) en meteen een externe voeding/laadoplossing voorzien omdat het originele laadstation ontbreekt.
- **Wat heb ik bijgeleerd?** Hoe je een onbekend carrier board fysiek demonteert en de aanwezige schakelingen logisch reconstrueert zonder schema of chipnummers, en welke laadeisen het 14,8V 5Ah (4S Li-Ion, max. 16,8V) accupakket heeft.
- **Wat plan ik de volgende periode?** Onze MVP realiseren: een eigen veilig laadsysteem voorzien om de robot betrouwbaar in werking te krijgen, en een eigen webinterface bouwen voor lokale besturing en monitoring.

---

## Week 2 — Logmoment 3: Maandag 30 nov – Woensdag 2 dec 2026
**Focus:** Lokale REST API Reverse-Engineering (`:8080`), Externe 14,8V Voeding & Camera Verificatie

- **Wat heb ik gedaan?** Open-source API-client (`eeve_mower_willow`) geanalyseerd (`coordinator.py`, `sensor.py`, `camera.py`, `__init__.py`) om alle lokale `:8080` REST-endpoints in kaart te brengen. Software-naar-hardware mapping gedocumenteerd in `docs/PCB_REVERSE_ENGINEERING.md` en **ADR-004** (Jetson Nano als blackbox via `:8080` API) vastgelegd. De robot gewekt met een externe **14,8V DC labvoeding** op het thuisnetwerk (`192.168.129.33`), de lokale interface verbonden en de live frontcamera (`/image/front/img.jpg`) succesvol geactiveerd.
- **Wat ging goed?** Alle JSON-telemetrievelden en bewegingscommando's achterhaald zonder de firmware te wijzigen, en directe live camerabeelden binnengehaald via `:8080` ondanks dat het frontschermpje "Offline" (geen EEVE-cloud) meldt.
- **Wat zou ik nu anders doen?** Meteen een externe 14,8V/laadvoeding aansluiten tijdens netwerktests, zodat de robot niet in batterijbesparende slaapstand valt en onbereikbaar wordt op het netwerk.
- **Wat heb ik bijgeleerd?** Een gesloten embedded systeem veilig als blackbox aansturen via REST, JSON-telemetrie koppelen aan fysieke PCB-sensoren (`R005` shunt, STM32 `U15`, reed-switch) en een REST-interface opzetten die zowel een web-UI als *Sim-to-Real* RL-modellen ondersteunt.
- **Wat plan ik de volgende periode?** Een veilig 4S Li-Ion laadsysteem voorzien en starten met de bouw van onze eigen **webinterface** (live camera, besturing en wisselbare RL-modellen) samen met **InfluxDB & Grafana**.
