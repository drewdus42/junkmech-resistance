# JunkMech Resistance

An open-world Three.js mech survival game for web and Android. Scavenge an alien-overrun island, build and upgrade your mech at the Junkyard, rescue survivors, and tear down alien strongholds—solo or in 4-PIN co-op.

## Play

- **Browser (GitHub Pages):** https://drewdus42.github.io/junkmech-resistance/
- **Android APK:** Download `JunkMech Resistance.apk` from [Releases](https://github.com/drewdus42/junkmech-resistance/releases/latest) (or the repo root)
- **Offline:** Open `index.html` directly in any WebGL 2 browser

## Features

- **Scavenge & Build:** Start on foot, strip wrecks and gas stations for parts and fuel, and assemble your mech at the Junkyard workshop.
- **Modular Upgrades:** Craft arm weapons, alternate legs and chassis, utility modules, and alien crystal infusions.
- **Rescue & Expand:** Rescue trapped survivors across the island to unlock new workshop tiers, and destroy alien strongholds.
- **4-PIN Co-op:** Host or join friends directly in the browser via PeerJS / WebRTC with a shared world and per-player loadouts.
- **Play Anywhere:** Supports keyboard + mouse, standard gamepads, and mobile touch controls.
- **On-Foot Interaction Circle:** Step out of the mech and a ring appears on the ground around it — step inside to board or repair the mech (the ring lights up amber when you're in range, teal when you're outside).

## Controls

| Action | Keyboard + Mouse | Gamepad |
| --- | --- | --- |
| Move / Sprint | `WASD` / Arrows + `Shift` | Left Stick / D-pad + `LT` |
| Aim / Fire or Punch | Move mouse to aim (always tracks cursor) + Left Click to fire | Right Stick aims only + `RT` fires |
| Scavenge / Interact / Workshop | `E` | `A` |
| Boost | `Space` | `B` |
| Exit / Enter Mech | `X` | `X` |
| Repair (on foot) | `R` | `Y` |
| Refuel / Recall | `F` / HUD button | `LB` / `RB` |
| Inventory / Map / Pause | `Tab` / `M` / `Esc` | `L3` / View toggles map / Menu |
| Menus & Workshop | Click / `Esc` | D-pad or stick jumps to the nearest button in that direction · `LB`/`RB` switch workshop tabs · `A` select · `B` back · left stick rotates the mech in the workshop |

On foot in the open world the survivor visibly holds a pistol in their right hand and rounds leave from its muzzle (no gun is shown during the pre-mech intro or the build screen). On-screen key prompts use PromptFont glyphs for whichever device was used last. Scavenged props never respawn, and saves whose destructible layout no longer matches the current map start with a fresh world instead of relocating props.

## Development

Requires Node.js.

```bash
npm install
npm run dev      # Build and serve with live reload
npm run build    # Build standalone index.html
npm run apk      # Build signed Android APK
npm test         # Run audio and gameplay tests
```

## Credits

Bundles [Three.js](https://threejs.org/) (MIT), [PeerJS](https://peerjs.com/) (MIT), and [PromptFont](https://shinmera.com/promptfont) (SIL OFL).
