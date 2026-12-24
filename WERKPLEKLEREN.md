# 📘 Werkplekleren Logboek — BarkBot OS

**Student:** Malik Bogonluri  
**Opleiding:** Graduaat Internet of Things (Thomas More, Antwerpen)  
**Academiejaar:** Q6 2026–2027  
**Stageproject:** BarkBot OS (EEVE Toadi PRO ombouw naar lokale indoor rover)  
**Laatste update:** Dinsdag 22 december 2026  

> **Netwerktoelichting:** `OpenHotspot` is de lokale Wi-Fi-hotspot van de laptop waarop de Toadi verbindt (`10.42.0.191`); `mnet-home` is de naam van mijn thuis-Wi-Fi-profiel in NetworkManager.

---

## Overzicht Sprintstand (gekoppeld aan `SPRINT_LOG.md`)
- **Sprint 1 (24 nov – 5 dec 2026):** Afgerond (`Story 1.1` t/m `1.4`) — hardware audit, demontage carrier board (`TPCB0000008`), blackbox-API op `:8080`.
- **Sprint 2 (vanaf 7 dec 2026):** Actief — `Story 2.3` (*willow-mobile-ui*) afgerond; `Story 2.4` (*Follow a Person*) in uitvoering; `Story 2.1` (4S Li-Ion voeding/laden), `Story 2.2` (InfluxDB v2 + Grafana + `collector.py`) open; `Story 2.5` (fysieke ESP32-joystickbesturing) afgerond.
- **Sprint 3 (Backlog):** `Story 3.1` (RL Policy Runner verplaatst uit Sprint 2), `Story 3.2` (*Sim-to-Real*), `Story 3.3` (optionele ESP32-S3 + servo/ToF).

---

## Logboekmoment 1: Dinsdag 24 november – Woensdag 25 november 2026
**Focus:** Projectopstart, Architectuurontwerp & Sprint Planning (Story 1.1)

- **Wat heb ik gedaan?** Scope en doelstellingen van BarkBot OS (ombouw van de EEVE Toadi robotmaaier na het faillissement van de fabrikant) uitgewerkt voor oplevering binnen 2 maanden; Git-repository opgezet met `README.md`, `docs/BarkBot-OS.drawio`/`.svg`, `HANDLEIDING.md`, `SPRINT_LOG.md` en ADR-001/002 (LAN-only).
- **Wat ging goed?** Duidelijke opdeling in Agile User Stories en een schaalbaar vector-blokdiagram.
- **Wat zou ik nu anders doen?** Eerst fysieke hardware openen en labels controleren voordat spanningen (zoals een veronderstelde 24V-accu) in het initiële schema komen.
- **Wat heb ik bijgeleerd?** End-of-life IoT-hardware herontwerpen naar een lokale architectuur en technische keuzes vastleggen in ADR's.
- **Wat plan ik de volgende periode?** Reinigen, maaidek demonteren, interne printplaat en batterij inspecteren en eerste opstarttest doen.

## Logboekmoment 2: Donderdag 26 november – Vrijdag 27 november 2026
**Focus:** Demontage Carrier Board, PCB Reverse-Engineering & Vaststellen Laadsysteem/MVP

- **Wat heb ik gedaan?** Toadi gereinigd, maaidek gedemonteerd en carrier board (`TPCB0000008 ind: 05B`) onderzocht; IC-behuizingen, spoelen, shunts (`R005`), MOSFET-bruggen en connectoren gedocumenteerd (27 foto's in `docs/PCB_REVERSE_ENGINEERING.md`); MAC-adres (`48:b0:2d:67:ad:33`) geverifieerd en vastgesteld dat een laadstation ontbreekt.
- **Wat ging goed?** Herleiden van de echte hardware (NVIDIA Jetson Nano, gesloten STM32 `U15`, 3-fase BLDC-drivers, buck-converters) en succesvolle eerste boot.
- **Wat zou ik nu anders doen?** Rekening houden met de magnetische reed-schakelaar bij open kap en sneller een externe voedings-/laadoplossing voorzien.
- **Wat heb ik bijgeleerd?** PCB-reconstructie op basis van behuizingen en spoorbanen; voedings- en laadeisen van een 4S Li-Ion pakket (14,8V nominaal, max. 16,8V).
- **Wat plan ik de volgende periode?** Veilig laad-/voedingssysteem uitwerken en eigen lokale webinterface bouwen.

## Logboekmoment 3: Maandag 30 november – Woensdag 2 december 2026
**Focus:** Lokale REST API Reverse-Engineering (:8080), Hotspot-verbinding (10.42.0.191) & Camera/Interface Verificatie

- **Wat heb ik gedaan?** `eeve_mower_willow` geanalyseerd voor `:8080` endpoints, software-naar-hardware mapping en ADR-004 toegevoegd (blackbox-benadering via REST API), externe 14,8V DC labvoeding en `OpenHotspot` (`10.42.0.191`) opgezet en `/image/front/img.jpg` geverifieerd.
- **Wat ging goed?** Stabiele, geïsoleerde verbinding zonder schoolnetwerk te belasten; live camerabeeld ondanks "Offline"-cloudmelding op het frontscherm.
- **Wat zou ik nu anders doen?** Externe voeding en geïsoleerde hotspot direct bij netwerktests klaarzetten.
- **Wat heb ik bijgeleerd?** Blackbox-integratie via lokale REST API en koppeling van JSON-telemetrie aan fysieke PCB-onderdelen.
- **Wat plan ik de volgende periode?** 4S Li-Ion laad-/voedingsoplossing, webinterface en InfluxDB + Grafana telemetrie opzetten.

## Logboekmoment 4: Donderdag 3 december – Vrijdag 4 december 2026
**Focus:** Opzetten Eigen Webinterface (`willow-mobile-ui`), Relay-Architectuur & Handmatige Rijbesturing (:8080)

- **Wat heb ik gedaan?** Fastify-relay (`backend/server.js`), Svelte-frontend (`frontend/src/routes/+page.svelte`), simulatiemodus (`sim.js`) en scripts (`net-switch.sh`, `run-dev.sh`) opgezet; handmatige rijcommando's (`startmanualdriving`, `forward`, `backwards`, `spinaround`, `stop`, `releaseEmergencyStop`) en live camera/telemetrie gekoppeld.
- **Wat ging goed?** Relay schermt afwijkende HTTP-methodes (`PUT`/`GET`) af en maakt veilig simuleren vóór motoractie mogelijk.
- **Wat zou ik nu anders doen?** Direct `turnRadius=0.0` meegeven in eerste lineaire tests.
- **Wat heb ik bijgeleerd?** Omgaan met navigatie-API's, parameters en relay-architectuur.
- **Wat plan ik de volgende periode?** Dog-companion acties, LED-visor emoties en audio met volumeregeling toevoegen.

## Logboekmoment 5: Maandag 7 december – Woensdag 9 december 2026
**Focus:** Dog-Companion Gedragspresets, LED-Visor Expressies (`showEmotion`) & Audio-Reverse-Engineering

- **Wat heb ik gedaan?** Samengestelde acties (`greet`, `wiggle`, `bow`, `search`, `happySpin`) in `backend/server.js` uitgewerkt, `PUT /api/maintenance/showEmotion` + `EyeController` geïntegreerd en audio-endpoints (`sound/play`, `sound/stop`, `masterVolume`) geanalyseerd.
- **Wat ging goed?** Vloeiende sequenties en ontdekking dat `showEmotion` de LED-matrix aanstuurt ondanks HTTP 500 van de firmware.
- **Wat zou ik nu anders doen?** Bij ongedocumenteerde endpoints altijd fysiek controleren in plaats van alleen op HTTP-statuscodes te vertrouwen.
- **Wat heb ik bijgeleerd?** Combineren van beweging, LED-expressies en audio, plus foutafhandeling voor afwijkende statuscodes in een relay.
- **Wat plan ik de volgende periode?** Audio/volume (0–100%) afronden en integreren in `BarkBot-OS` (Story 2.3).

## Logboekmoment 6: Donderdag 10 december 2026
**Focus:** Audio/Volume-Regeling (`R2D2.wav` & `masterVolume`), Repository-Integratie (`BarkBot-OS`) & Sprint 2 Update

- **Wat heb ik gedaan?** Audio- en volumeregeling via `curl` en `/api/act` geverifieerd, knoppen en slider (`0–100%`) in Svelte 5 (`+page.svelte`) werkend gemaakt, `willow-mobile-ui` en Python-modules geïntegreerd in `malik019/BarkBot-OS` en Story 2.3 op `Done` gezet.
- **Wat ging goed?** Zuivere audio- en volumeregeling zodra `masterVolume` als JSON-integer werd doorgestuurd.
- **Wat zou ik nu anders doen?** Gerichter patchen op exacte componentregels om dubbele UI-elementen te vermijden.
- **Wat heb ik bijgeleerd?** Svelte 5 reactivity met Fastify-relay en gestructureerde Git-integratie.
- **Wat plan ik de volgende periode?** Story 2.2 (InfluxDB v2, Grafana & `collector.py`), 4S Li-Ion voeding/laden en verdere companion-/follow-functies.

## Logboekmoment 7: Maandag 14 december – Woensdag 16 december 2026
**Focus:** *Follow a Person*-architectuur, Dashboard-integratie (`willow-mobile-ui`) & Relay-koppeling (Story 2.4)

- **Wat heb ik gedaan?** In het *Workshop Dog Companion*-paneel (`BLADE DISCONNECTED`, `Rover mode: Standby`) de knoppen **Look for Person**, **Follow Cue**, **Follow Person**, **Stop Follow** en **Lost Person** uitgewerkt naast de bestaande handmatige stappen (**Step Fwd (0.2m)**, **Step Back (0.2m)**, **Spin Left 45°**, **Spin Right 45°**, **Happy Spin (360°)**) en **Dog Mode Eyes**; `followStep` en `lastStep` in `backend/server.js` + live statusbadge toegevoegd; `/events/follow` (SLAM-keyframes) geanalyseerd en `tracker/follow_person.py` met camerafallback opgezet.
- **Wat ging goed?** Duidelijke scheiding tussen handmatige acties en volgknoppen; SLAM-berichten verstoren de fallback-tracker niet.
- **Wat zou ik nu anders doen?** Eerst exacte WebSocket-payloads inspecteren vóór aannames over native boundingboxes.
- **Wat heb ik bijgeleerd?** Hybride detectie- en regelkring tussen Python-tracker, Fastify-relay (`:3001`) en Svelte 5-dashboard (`:5173`).
- **Wat plan ik de volgende periode?** Live testen op `OpenHotspot`, blob-filtering aanscherpen, netwerkscripts opschonen en `SPRINT_LOG.md` bijwerken.

## Logboekmoment 8: Donderdag 17 december – Vrijdag 18 december 2026
**Focus:** Live *Follow a Person*-tests, Blob-filtering, Netwerk-switching (`OpenHotspot` / thuisnetwerk) & Sprint 2/3-herstructurering

- **Wat heb ik gedaan?** Live tests met `tracker/follow_person.py` en `followPerson` (`enabled: true/false`) uitgevoerd en netjes afgesloten; motion-fallback aangescherpt (`MOTION_DIFF_THRESHOLD`, `MOTION_MIN_PIXELS`, `MOTION_MAX_AREA`) tegen belichtingsverschuivingen; `net-switch.sh` en `~/.local/bin/net-flip` hersteld (alias-overschrijving opgelost, `TM_Intern`/`TM_intern` rechtgezet, `status` zonder toggle, `mnet-home` als standaard thuisprofiel naast `OpenHotspot`); `SPRINT_LOG.md` bijgewerkt met **Story 2.4** (*Follow a Person*), **Story 2.5** (*fysieke ESP32-joystickbesturing*) en **Story 3.1** (RL Policy Runner naar Sprint 3).
- **Wat ging goed?** Voorspelbaar stopgedrag, opgeschoonde netwerkovergang en heldere sprintafbakening.
- **Wat zou ik nu anders doen?** Meteen `which -a` en `alias` controleren bij CLI-wijzigingen en omgevingsvariabelen per locatie scheiden.
- **Wat heb ik bijgeleerd?** Lichtgevoeligheid van eenvoudige JPEG-bewegingsdetectie en betrouwbaar `nmcli`-schakelen met UUID's en shell-functies.
- **Wat plan ik de volgende periode?** Starten met **Story 2.5** (ESP32-joystickbesturing), verder met **Story 2.2** (InfluxDB v2 & Grafana) en stabiliseren van *Follow a Person*.

### 23 december 2026 — ESP32-joystick & Fastify-relay: timinganalyse en `ensureManualDriving`-cache

* **Relay-overhead vs. directe rover-API:** Metingen met `curl` toonden aan dat de Fastify-relay (`:3001`) zelf nauwelijks vertraging introduceert: `moveForward` kwam uit op **14,4 ms** totaal (tegen **5,7 ms** direct op Toadi `:8080`, delta ~8,7 ms) en `spin` op **73,0 ms** (tegen **6,9 ms** direct op `/navigation/spinaround`).
* **Caching van `ensureManualDriving`:** Omdat elke bewegingsactie in `backend/server.js` vooraf `PUT /api/navigation/startmanualdriving` aanriep, is een per-IP cache met 60s TTL, in-flight lock en reset bij fouten toegevoegd. Na herstart zakte `spin` van **89,6 ms** (`spin-1`, arming) naar **12,6 ms** (`spin-2`, cache hit).
* **Alpha-firmware & stop-and-go gedrag:** De resterende stop-and-go-ervaring op de ESP32-joystick (`10.42.0.119`) wordt niet veroorzaakt door de relay, maar door discrete stap-/boogcommando's in de alpha-firmware (geen continue 360°-tanksturing), het vermijden van automatische `stop`-annulering bij stick-release en de send-cooldown in `esp32_joystick.ino`.
