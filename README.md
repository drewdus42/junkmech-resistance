# JunkMech Resistance

An open-world Three.js survival prototype. The junkyard is your home base on an island overrun by aliens. There are no waves or timers forcing a return to the shop.

## Play

Open **index.html** in a WebGL 2 browser. The game includes Three.js and generates the models, textures and terrain locally. Single-player makes no network requests; the optional **Co-op (4-PIN)** mode connects players through PeerJS / WebRTC.

For a development session in this folder, use **npm run dev** and open the address printed in the terminal. The default is [http://127.0.0.1:5173](http://127.0.0.1:5173). Windows PowerShell can also use **npm.cmd run dev**.

Choose **Start scavenging** (or **New Game**), then begin **on foot** inside the Junkyard with no mech. Scavenge the five scrap piles around the yard—together they hold exactly the parts needed for your first mech—then step onto the yellow pad and press **E** to watch the mech-building montage. Pressing a movement key on the title screen resumes a save instantly.

| Input (keyboard + mouse) | Gamepad (standard mapping) | Action |
| --- | --- | --- |
| WASD or arrows | Left stick / D-pad | Move relative to the screen (burns Gas); push fully to sprint |
| Shift (hold) | LT (hold) | Sprint: 1.45x movement, drains 1.25x Gas per metre |
| Mouse **always** (no click needed) | Right stick | Aim — the mech's upper torso, arms and guns constantly face the cursor/aim stick, even while walking or scavenging |
| Left click (hold) | RT or push right stick fully | Punch, or fire mounted arm guns; fire the unlimited-ammo pistol on foot |
| Space (needs Boost thrusters module) | B | Boost in your movement direction, or while standing |
| E | A | Use: stand by a wreck/station to scavenge (2.4 s pile / 4.2 s vehicle / 5.2 s gas station), rescue rooftop survivors, enter the workshop, build the mech |
| X | X | Exit / enter the mech anywhere |
| R | Y | Repair the mech on foot beside it (Metal + Wires + Wood, scaled by damage) |
| F | LB | Pour 1 stored Gas can into your mech's fuel tank (+40 Fuel). The tank also **auto-pulls** a stored can whenever Fuel drops below 40 |
| Recall button (HUD) | RB | Return beacon module: teleport you and the mech to the Junkyard (5 min recharge) |
| Tab | L3 | Open or close your Parts Inventory &amp; Cargo Hold manifest |
| M | View / Back | Open or close the large 5× island map |
| Escape | Menu / Start | Pause, debug menu, new game, resume or leave a menu |
| Speaker button | — | Mute or unmute game audio. The setting persists between sessions |

On menus the gamepad can be used entirely without mouse/keyboard: **D-pad / left stick** moves the focus highlight, **A** activates the focused button, **B** goes back, and **Start** pauses/resumes. Any connected standard-mapping pad is polled automatically; the last-used device decides which glyphs the UI shows.

**PromptFont control prompts.** Every on-screen control hint uses the bundled **PromptFont** vector icon font (copied to `src/promptfont.ttf`, embedded into `index.html` as a data URL at build time), so instead of text like "E Scavenge" you see the real keyboard key, mouse or gamepad button art. Prompts are device-aware: keyboard/mouse glyphs when you last used mouse or keys, Xbox-style gamepad glyphs after any pad input, and plain labels on touch. Help (How to play) shows the full control table for the active device.

**Mobile-landscape interface.** The HUD is laid out for landscape phones and tablets like a standard mobile action game: a compact status card top-left (hull + shield bar, fuel bar with stored-Gas badge, cargo, Repair, six resource counters and the radio tracker), a top-right utility bar (Cargo, sound, map, pause) with the minimap and clock underneath, the move stick bottom-left and the aim/fire stick bottom-right. The **Boost** ability button sits above the aim stick and the large amber **Action** button (Scavenge / Rescue / Workshop / Build) sits beside it under the right thumb, with the context dialog floating between the sticks. Zone banners and toasts sit clear of the controls, and the on-foot intro shows only the move stick. Menus use full-screen cards: the title screen is a two-column logo + menu layout, pause is a Resume + 3×2 tile grid, the workshop is a full-height side sheet (preview on the left, tabs → scrollable list → pinned amber CTA on the right), the map is a full overlay with a header legend, and Debug / Inventory / Co-op use compact two-column layouts.

On touchscreens, use the two-stage virtual thumbsticks: **left stick** inner ring walks and outer ring sprints; **right stick** inner ring aims and outer ring aims + fires. A dedicated **Boost** button appears above the right stick once the Boost thrusters module is equipped. Landscape gives a wider view; the layout also falls back gracefully in portrait.

## Refit & infuse your mech

You start with a **50 HP Scavenger** on lumbering **Reverse-joint** legs with **no guns—only twin hydraulic Wrecking Fists**. Weapons can only be mounted or swapped at the Junkyard workshop, and you can assemble and install **up to 2 guns (one on your Left Arm and one on your Right Arm)**. Arm weapons include the **Rivet gun**, **Twin pipes**, **Slug rifle**, and the **Flamethrower**—a short-range cone that bathes several targets at once with piercing flame puffs, uses **no fuel or ammo** (unlimited like every other gun), costs stored Gas to build, and swaps to a violet **Plasma flamer** in energy mode.

Salvage across a **destructible island**:
- **6 Salvage Materials**: Collect **Metal**, **Wood**, **Wires**, **Glass**, **Batteries**, and **Gas** (plus glowing purple **Alien Crystals** from defeated cyborgs and stronghold cores).
- **Gas / Fuel is a resource again**: scavenging cars, fuel tankers and oil tanks fills your mech's fuel tank first; any overflow goes into your inventory as stored **Gas** (cargo in the field, Junkyard storage at home). The tank **auto-pulls a stored Gas can whenever Fuel drops below 40** (+40 Fuel, cargo first then Junkyard storage), so carried cans keep the mech running automatically; pressing **F** (or tapping **+** in the Parts Inventory) also pours a can manually. **Fuel tanker trailers** (12 cans), **oil tanks** (6 cans) and **one gas station in every town area** (downtown + all 12 outer highway hubs, each with a big **18-can / up to 720 Fuel** reserve plus Metal, Wires, Glass & Battery) carry lots of fuel, so a single stop can keep you running for a long expedition. Scavenging a gas station drains it dry: it stays standing as a building but can no longer be scavenged. Flamethrower blueprints also cost stored Gas as a crafting material—never as ammo.
- **Scavenge vs. Shoot**: Standing beside a car, fuel tanker, gas station, container, appliance heap or utility pole and pressing **E** takes ~2 seconds to carefully strip **2–3× more intact parts** and siphon **Gas**. **Streetlamps cannot be scavenged**—only broken—and some faulty ones flicker randomly. Shooting wrecks blasts most parts apart for minimal yield—and shooting fuel tanks detonates them (a few Gas cans survive the blast)! Trees, boulders, barricades, poles, containers, and town buildings can all be blasted or rammed down into rubble.
- **Finite salvage**: scavenged cars, scrap piles, fuel tanks, containers and gas stations **never respawn**. Once the island's salvage is stripped, it is gone.
- **Overflow drops stay put**: when your cargo hold has no room, the extra parts/cans drop on the ground beside the wreck and **stay where they fall**—they never hop or magnetize toward the mech as you drive away. They re-arm only after you leave their vicinity (>10.5 m) and come back; return later with cargo space and they are collected normally. Parts jettisoned with **−** in the inventory also stay put instead of flying back into the cargo hold.
- **Mech Fuel &amp; Cargo Limit**: **Fuel draw has been halved** (0.145 Gas per metre driving, 1.05 per boost; sprint and module multipliers still apply on top). Running empty with no stored Gas throttles your engine to a sputtering crawl until you scavenge more Gas or pour a can. Your mech's **Cargo Hold** has limited space—periodically return to the yellow Junkyard pad to automatically unload carried parts into your permanent **Junkyard Stash**.
- **Assemble, Then Equip**: On the yellow Junkyard pad, press **E** to zoom into your mech. Every upgrade module, gun, leg set, and chassis is first **Assembled** from specific salvaged materials (`Metal`, `Wood`, `Wires`, `Glass`, `Battery`, `Gas`), and then **Equipped** onto your mech.

| Slot | Part | Cost | Effect |
| --- | --- | ---: | --- |
| Legs | Reverse-joint | Starter | 20% shorter boost cooldown |
| Legs | Quadruped | 16 scrap | 20% faster movement on wheel-strut legs |
| Legs | Tank tracks | 24 scrap | 30% less incoming damage and double ram damage, 18% slower |
| Legs | Multi-leg crawler | 20 scrap | 12% faster movement and 15% less incoming damage |
| Legs | Hover legs | 25 scrap | **Unlocked by the Anti-grav core infusion + Engineer** · anti-grav hover skirt, +25% speed, glides silently, +2 cargo (10% less damage taken, lighter ram) |
| Chassis | Scavenger | Starter | Picks up loose scrap from 2 m farther away |
| Chassis | Breaker | 20 scrap | 25% less incoming damage, 10% slower |
| Chassis | Dynamo | 24 scrap | 25% faster firing with any gun |
| Infuse | Energy core | 6 crystals | Unlocks alien energy mode for every gun including the Plasma flamer (toggle freely under Arms) |
| Infuse | Phase drive | 4 crystals | Boost cooldown reduced by 35% + crystal leg struts |
| Infuse | Flux shield | 8 crystals | Unlocks the **Flux shield emitter** module in the Modules bench (does not grant shield by itself) |
| Infuse | Anti-grav core | 10 crystals | Unlocks **Hover legs** at the Legs bench — also requires the Engineer NPC rescued |

Bonuses multiply. A Breaker on tracks takes 52.5% of normal damage, rounded to whole points. The claw, saw and power coupler identify the chassis. Your chosen gun remains the active weapon.

**Modules** are assembled from parts, then equipped. Newly added modules:
- **Twin headlights** (4 Metal, 2 Wires, 3 Glass, 1 Battery): bolts twin glowing lamps to the cab and casts real twin light beams forward at night. The old always-on mech point light is gone—without this module the mech carries no light at all.
- **Flux shield emitter** (8 Metal, 6 Wires, 4 Glass, 5 Battery, unlocked by the Flux shield crystal infusion): grants a **40 HP energy shield** that absorbs damage before the hull. After 4 s without damage its remaining HP recharges slowly; if its HP is fully depleted the emitter collapses and goes on a **10-second cooldown before restarting at full 40 HP**. The shield state shows on the purple bar under the hull meter.

**Crystal modules** cost Alien Crystals in addition to parts and are locked behind rescuing the **Scientist** (they are hidden from the Modules bench until then):
- **Xeno scanner** (6 crystals + 10 Metal, 8 Wires, 5 Glass, 4 Battery): reveals aliens as **purple dots** on the island map and minimap (within detection radius) and adds **+50 m** to the mech's detection radius.
- **Command uplink** (10 crystals + 18 Metal, 12 Wires, 4 Glass, 6 Battery): while you are on foot the mech **follows you** (stopping nearby) and **auto-fires its mounted guns** (or hydraulic fists up close) at aliens around you. Without it the mech stays where you got out.
- **Return beacon** (15 crystals + 16 Metal, 14 Wires, 6 Glass, 8 Battery): a HUD Recall button teleports you and the mech back to the Junkyard pad. It then has a **5-minute (300 s) recharge** shown on the button.
- **Roof sentry turret** (14 crystals + 20 Metal, 10 Wires, 6 Glass, 8 Battery): bolts a small rotating turret to the roof that auto-aims and fires **360°** around the mech at aliens within 15 m for pistol-level damage (8).
- **Long-range radar** (10 Metal, 8 Wires, 4 Glass, 4 Battery; no crystals): extends the mech's map/minimap **detection radius by +120 m**.

### On foot, repair & map detection

- **Exit / Enter Mech**: the on-screen **Exit Mech** button (or **X**) steps the survivor out anywhere. On foot you walk, sprint, scavenge wrecks, and shoot a **pistol with unlimited ammo** (aim/fire with the right stick or mouse). The survivor and mech share one inventory (cargo hold + Junkyard storage). The **Enter Mech** button (or X) boards again when standing within ~3.8 m; while on foot the survivor has 100 HP and hostile fire hurts the survivor, not the parked mech (if overwhelmed, you recover at the Junkyard beside the mech).
- **Repairs** are done **on foot**: press **Repair** / **R** (or the amber action button) beside the damaged mech. Cost is a combo of **Metal, Wires & Wood**, rounded up per resource, and scales with the damage being repaired (0.16 Metal, 0.12 Wires, 0.10 Wood per hull point). Repair time also scales with damage (1.2 s + 0.11 s per hull point). There is no full-cost gate: the job uses whatever resources you have available and **repairs as far as they can cover**. Walking away cancels the job without spending anything.
- **Map & minimap markers** are intentionally minimal: **yellow dots** = scavengeable piles/cars, **?** badges = survivors to rescue, teal arrow = you, orange diamond = the parked mech (plus co-op partner arrows), and **large alien strongholds** (purple dome icon + name + faint territory ring) are **always shown on the full island map**, regardless of the detection radius or scanner. The minimap shows no bases. Loot and the old Junkyard icon are never drawn. Yellow dots and scanner-purple alien dots only appear within a **detection radius around the mech** — **100 m base**, **+120 m** with the Long-range radar, **+50 m** with the Xeno scanner — drawn as a translucent bubble on the full map with `◎ Detect N m` in the legend.
- **Workshop gating**: things that cannot yet be built because their NPC isn't rescued are hidden rather than greyed out — gun blueprints until the Weapons Specialist, alternate legs/chassis until the Engineer, crystal modules/shield/infuse tab/energy unlock until the Scientist, Hover-leg infusion until the Engineer.

## The island

- Build the **Salvage radio** module first so distress signals appear in the HUD, on the map and as an arrow at the screen edge. Rooftop survivors are trapped by aliens circling the building. Clear a building's guards, press **E** to bring the survivor down, and escort them back to the Junkyard.
- Escorted survivors follow you, can be knocked out by aliens, and get back up after a 7-second countdown—they cannot die. Reaching the Junkyard saves them and unlocks a workshop discipline: **Weapons Specialist** → gun crafting, **Engineer** → alternate legs & chassis (plus Hover legs with the Anti-grav core), **Scientist** → crystal infusing. Saved survivors **stay standing around the Junkyard** near the yellow pad and workshop, watching your mech roll out, instead of vanishing.
- New modules include the **Afterburner chamber** (+50% boost duration), **Fuel economizer** (-30% Gas burn) and **Hydraulic hammer** (+60% Wrecking Fist damage). Boost now shoots flames from the rear stacks and bleeds momentum smoothly back to walking speed.
- The Junkyard is sealed except for its automatic sliding gate, which opens for you and followers and closes behind you.
- Survivors are spread across the island in unlock order: **Weapons Specialist** at the West Diner hub (~158 m), **Engineer** at the Northeast Cafe roof (~278 m), **Scientist** at the East Diner hub (~431 m). Their rooftop guards must be cleared before they can climb down.
- Modules now physically grow the mech: the starter Scavenger is stripped to a bare frame, and fitted modules bolt on the fridge rack, engine & twin rear thrusters, roll cage, armor plates, roof instruments and fuel tanks. Boost requires the **Boost thrusters** module; boost momentum now lerps smoothly back to walking speed.
- Title/Pause include **New Game**, **Settings** (drag-and-drop control/joystick layout editor with saved positions) and a **Debug** menu (toggle role unlocks, add supplies/crystals, refill, clear guards, equip all modules, invincible, infinite fuel).
- Strip cars and scrap piles up close, or shoot them and collect the dropped metal.
- Watch for hovering Wardens and fast Harriers firing at range. Armored Crushers and spined Hounds close in to attack. **The starter city around the Junkyard is a no-ranged-alien zone** (within 140 m of the island centre): Wardens/Harriers rolled there become Hounds, so early fights are melee-only. Ranged aliens still guard the outer districts and rescue sites.
- The streetlamp that used to stand in the Junkyard gateway was moved aside to the fence corner so the gate is clear.
- **Crystal-bearing aliens are visibly infused**: every enemy that drops a purple Alien Crystal (all **Crushers**, plus **Tier 2+ outer-island elites** — elite Wardens and high-tier Harriers/Hounds) grows **purple crystal clusters** from its carapace, carries violet energy halos and has a purple emissive tint, and shows as a purple dot on the minimap. Plain low-tier aliens have none of that and never drop crystals.
- Return to the yellow workshop pad to craft weapons, assemble modules, install armor or fit a salvage magnet — then exit the mech and repair it by hand with Metal, Wires & Wood.
- Night makes aliens faster. Four bases control the purple territories on the map. Each base replaces its own patrols while its power core is active.
- Shoot the four shield pillars from outside the barrier. The shield blocks bullets, walking and boosting until every pillar is gone.
- When the shield drops, turrets can fire. Destroying hatcheries slows reinforcements. Destroy the core to remove the whole base and its garrison permanently. You can keep exploring afterward.
- **Losing your mech**: when hull HP hits 0 the mech is destroyed. Its **entire cargo hold** spills onto the ground at the wreck site, together with **about half (rounded up) of the resources invested in the base mech and every upgrade/blueprint it carried** (base frame, gun copies, assembled modules, alternate legs & chassis) plus **half the crystals spent on its infusions**. Drive back to the wreck to pick the loot up — a fresh mech cannot carry it all in one trip. You respawn at the Junkyard in a new **base mech with no upgrades** (fists only, no guns/modules/infusions/blueprints, 50 HP, 100 Fuel, empty cargo). Your **Junkyard storage (stash), unspent crystals and rescued survivors are safe**.
- The game stores one save for this world version in local browser storage. The expanded island uses its own save slot and leaves the old prototype slot alone. Continue on the same browser and address. Opening the HTML directly and playing on a development server can produce separate saves. Progress may not persist if the browser blocks local storage.

## Co-op (4-PIN)

Pick **Co-op (4-PIN)** on the title screen or pause menu.

- **Host Squad** registers a room on PeerJS under your 4-digit PIN and shows the code (with a copy button). **Play while hosting** drops you into the island; the world keeps running while you wait in the lobby.
- **Join with 4-PIN** uses the on-screen keypad (or number keys / Backspace / Enter) and connects as soon as the fourth digit is entered. A joining partner always deploys **already in an assembled base mech** beside the Junkyard and can open the workshop straight away.
- Every player keeps **their own cargo, Junkyard stash, assembled upgrades, modules, infusions, hull and fuel**. Returning guest sessions remember their own loadout under a separate per-room save slot.
- The **island is shared**: stronghold shields, pillars and cores, destructible props (scavenged or shattered), dropped loot, hostile aliens and their health, and rescued survivor progression (rooftop rescues, escorts, unlocks, shared radio/dialog lines) are all host-authoritative and streamed to every partner.
- Partner mechs, shots, punches and boost rams are replicated visually; a partner's hits, scavenges, loot pickups and rescue attempts are forwarded to the host. The HUD shows a co-op chip (PIN + player count), partner markers on the minimap, overhead nametags with hull bars, and edge-of-screen arrows for distant partners.
- Disconnecting or closing the host drops the room cleanly for everyone; joining from the pause menu and leaving Co-op returns to solo play.

## Development

Use a recent Node.js release. The source archive omits node_modules. Run **npm install** once after extracting it. The ready-to-play index.html works without installing anything.

| Command | Result |
| --- | --- |
| npm run dev | Build, serve and reload after source edits |
| npm run build | Rebuild the self-contained index.html |
| npm start | Serve the last build on port 4173 |
| npm test | Check the audio graph, input, workshop, combat, saves, recovery and co-op |
| npm run sounds | Regenerate the sound bank after editing tools/soundbank.mjs, then run npm run build |

For a phone on a trusted LAN, use **npm run dev -- --host 0.0.0.0** and open the computer's LAN address with the printed port. The server serves only the built page and a development version number.

**Source guide**

- src/game.js handles input and game screens. src/survival.js holds game rules and persistence. src/coop.js holds the PeerJS 4-PIN host/join sessions and network protocol. src/rig.js builds the leg frames including Tank tracks and Hover legs; src/mech.js builds the arms, guns (including the Flamethrower) and fitted module hardware.
- src/view.js renders the scene and effects. src/actors.js and src/model.js build the characters and geometry.
- src/ground.js, src/island.js, src/yard.js, src/strongholds.js and src/props.js build the island and the compounds.
- src/patina.js generates the pixel texture atlas and shaders. src/grass.js builds the fields of low-poly grass.
- src/interface.js, src/logo.js, src/shell.html and src/game.css make the interface.
- src/audio.js mixes the original 24 kHz effects in src/soundbank.json. The bank is embedded in the HTML and APK. The first interaction enables audio. Walking sounds follow actual distance and change on dirt and pavement. The engine follows load, tracks and hover units have separate loops, and nearby alien and co-op shots pan with the camera.
- tools/test-audio.mjs checks individual playback, sustained flames, mute and background handling. Run `node tools/test-audio.mjs --listen` with FFmpeg installed to write a ten-second mono audition to listen.wav. This dry mix omits live stereo positioning and compressor processing.
- tools/test.mjs runs the real game modules with simulated browser input and a stubbed renderer. It does not check GPU output or device frame rates.

This build generates Web Audio sound effects locally and targets browsers. The Android WebView project under `android/` requests the INTERNET permission and allows PeerJS signaling through; `npm run apk` rebuilds index.html, packs the signed release APK and copies it to the project folder and the parent folder. Three.js r172 is distributed under the MIT license included in index.html; PeerJS 1.5.5 is distributed under the MIT license bundled in index.html. **PromptFont** by Yukari "Shinmera" Hafner (https://shinmera.com/promptfont) is distributed under the SIL Open Font License; `src/promptfont.ttf` and `src/promptfont-LICENSE.txt` are embedded in `index.html` from the `../promptfont` package.

