# 📓 Werkplekleren Logboek — Malik Bogonluri (Q6)

## Week 1 — Logmoment 1: Dinsdag 24 nov – Woensdag 25 nov 2026
**Focus:** Projectopstart, Architectuurontwerp & Sprint Planning (Story 1.1)

- **Wat heb ik gedaan?** Scope en doelstellingen van BarkBot OS vastgelegd (EEVE Toadi ombouwen naar lokale indoor rover). Git-repository opgezet met `README.md`, schaalbaar blokdiagram (`BarkBot-OS.svg`), `HANDLEIDING.md`, `SPRINT_LOG.md` en ADR-001/ADR-002.
- **Wat ging goed?** Heldere opdeling in Agile User Stories en een haalbare 2-maanden MVP-focus.
- **Wat zou ik nu anders doen?** Eerst fysieke labels op accu en PCB controleren voordat aannames over spanningen in het eerste diagram worden gezet.
- **Wat heb ik bijgeleerd?** Een cloud-afhankelijk IoT-toestel herarchitectureren naar een 100% lokale LAN-opstelling en keuzes vastleggen via Architecture Decision Records.
- **Wat plan ik de volgende periode?** Fysieke reiniging, demontage van het maaidek, reverse-engineering van het carrier board en eerste boot-test.

---

## Week 1 — Logmoment 2: Donderdag 26 nov – Vrijdag 27 nov 2026
**Focus:** Demontage Carrier Board, PCB Reverse-Engineering & Vaststellen Laadsysteem/MVP

- **Wat heb ik gedaan?** De Toadi gereinigd, het maaidek gedemonteerd en het volledige carrier board (`TPCB0000008 ind: 05B`) gedemonteerd om de printplaat aan boven- en onderzijde te bestuderen. Alle schakelingen en componenten in kaart gebracht en met 27 foto's gedocumenteerd in `docs/PCB_REVERSE_ENGINEERING.md` op GitHub (`malik019/BarkBot-OS`). Eerste succesvolle boot uitgevoerd (`MAC 48:b0:2d:67:ad:33`) en vastgesteld dat er geen laadstation aanwezig is bij dit toestel.
- **Wat ging goed?** Hoewel we vooraf dachten dat er een ESP32 in zat en nog niet wisten welke exacte hardware en configuratie aanwezig was, konden we door het carrier board te demonteren de PCB bestuderen en de echte schakelingen herleiden (NVIDIA Jetson Nano, gesloten STM32 `U15`, 3-fase BLDC MOSFET-bruggen, buck-converters en magnetische reed-schakelaar). Bovendien startte de robot direct op.
- **Wat zou ik nu anders doen?** Bij het testen met geopende kap direct rekening houden met de magnetische reed-schakelaar (dekselsensor) en meteen een externe voeding/laadoplossing voorzien omdat het originele laadstation ontbreekt.
- **Wat heb ik bijgeleerd?** Hoe je een onbekend carrier board fysiek demonteert en de aanwezige schakelingen logisch reconstrueert zonder schema of chipnummers, en welke laadeisen het 14,8V 5Ah accupakket heeft.
- **Wat plan ik de volgende periode?** Onze MVP realiseren: een eigen veilig laadsysteem voorzien om de robot betrouwbaar in werking te krijgen, en een eigen webinterface bouwen voor lokale besturing en monitoring.

---

## Week 2 — Logmoment 3: Maandag 30 nov – Woensdag 2 dec 2026
**Focus:** Lokale REST API Reverse-Engineering (`:8080`), Hotspot-verbinding (`10.42.0.191`) & Camera Verificatie

- **Wat heb ik gedaan?** Open-source API-client (`eeve_mower_willow`) geanalyseerd (`coordinator.py`, `sensor.py`, `camera.py`, `__init__.py`) om alle lokale `:8080` REST-endpoints in kaart te brengen. Software-naar-hardware mapping gedocumenteerd in `docs/PCB_REVERSE_ENGINEERING.md` en **ADR-004** (Jetson Nano als blackbox via `:8080` API) vastgelegd. Op de werkplek een externe **14,8V DC labvoeding** aangesloten en een eigen **netwerk-hotspot op de laptop (`10.42.0.191`)** opgezet, waarmee de lokale interface en live 4K-frontcamera (`/image/front/img.jpg`) succesvol werden geactiveerd.
- **Wat ging goed?** Door een eigen hotspot (`10.42.0.191`) op de laptop te draaien hadden we direct een geïsoleerd lokaal netwerk zonder het schoolnetwerk te hoeven scannen, en kregen we meteen live camerabeeld en telemetrie binnen via `:8080`.
- **Wat zou ik nu anders doen?** Meteen bij de start een externe 14,8V-voeding én een eigen laptop-hotspot opzetten voor geïsoleerde netwerktests tegen de auto-sleep van de robot.
- **Wat heb ik bijgeleerd?** Een gesloten embedded systeem veilig als blackbox aansturen via een lokale REST API over een eigen hotspot-subnet (`10.42.0.191:8080`), JSON-telemetrie koppelen aan fysieke PCB-sensoren (`R005` shunt, STM32 `U15`, reed-switch) en een interface ontwerpen voor zowel web-UI als *Sim-to-Real* RL-modellen.
- **Wat plan ik de volgende periode?** Direct doorpakken op de **eigen webinterface** (live camera, besturing en wisselbare RL-modellen) op 14,8V-voeding zolang de nieuwe 14,8V-accu's nog niet binnen zijn, gevolgd door InfluxDB & Grafana.
---

## Week 3 — Logmoment 4: Donderdag 10 december 2026
**Focus:** Eigen Webinterface (`willow-mobile-ui`), Dog-Companion Acties & Audio/Volume-Integratie (`:8080`)

- **Wat heb ik gedaan?** De lokale companion-webinterface (`willow-mobile-ui/`) uitgewerkt met een Fastify-backend (`backend/server.js`) en Svelte-frontend (`frontend/src/routes/+page.svelte`) verbonden met Toadi op `10.42.0.191:8080`. Handmatig rijden (`startmanualdriving`), vooruit (`PUT /api/navigation/forward` met `turnRadius=0.0`), achteruit (`GET /navigation/backwards`), draaien (`GET /navigation/spinaround`), stop (`PUT /api/navigation/stop`), dog-tricks (`greet`, `wiggle`, `bow`, `search`) en emotie-expressies (`showEmotion`) geïmplementeerd. Via `eeve_mower_willow` de audio-endpoints (`GET /maintenance/sound/play?fileName=R2D2.wav&volume=<0-100>`, `GET /maintenance/sound/stop` en `GET/POST /settings/audioPlayer/masterVolume`) achterhaald en een volumeregelaar (`0–100%`) plus `Sound: R2D2` en `Stop Sound` toegevoegd.
- **Wat ging goed?** Nadat de juiste HTTP-methoden en parameters uit `eeve_mower_willow` waren gehaald (`GET` met `fileName` en `volume` voor `/maintenance/sound/play`, en integer `0–100` op `/settings/audioPlayer/masterVolume`), werkte de relay (`/api/act`) direct en klonk het geluid luid en duidelijk.
- **Wat zou ik nu anders doen?** Bij wijzigingen in `+page.svelte` meteen op exacte regels matchen in plaats van meerdere inspringings-/regex-patches uit te voeren die eerst een dubbele slider veroorzaakten.
- **Wat heb ik bijgeleerd?** Hoe elk endpoint op `:8080` zijn eigen methode (`GET`, `PUT`, `POST`), query-parameters (`fileName`, `volume`, `turnRadius`) en reactiegedrag kan hebben (zoals HTTP `500` bij `showEmotion` terwijl de LED-ogen toch reageren), en hoe je een Svelte 5 slider (`bind:value`, `oninput`, `onchange`) koppelt aan de backend-relay.
- **Wat plan ik de volgende periode?** `willow-mobile-ui` integreren in `BarkBot-OS`, de BMS-telemetrie (`collector.py` + InfluxDB + Grafana) uitwerken en verder bouwen aan een stabiele voedingsoplossing en *Sim-to-Real* RL-besturing.
