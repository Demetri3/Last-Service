# Last Service

A single-player, first-person zombie survival prototype set in a rain-soaked Ontario bus depot. Hold three loading doors and two windows through three rounds. Between attacks, decide whether to spend your parts on the shotgun or the barricades.

**[Download Pre-Alpha 05 for desktop](https://github.com/Demetri3/Last-Service/releases/download/pre-alpha-05/Last-Service-05.html)** · [All playable builds](https://github.com/Demetri3/Last-Service/releases)

## Play Depot 03

1. Save the linked HTML file and open it in Chrome or Edge with graphics acceleration enabled. The game runs offline. If the browser displays source code, save the page as `Last-Service-05.html` or extract the repository ZIP and open the file inside `build`.
2. Leave **Start** set to **Full run** and click **Enter Depot**. Click inside the game if the mouse is free.
3. Press **E** at the spawn point for a free random weapon, or keep the Yardmaster shotgun. Use the opening 18 seconds to add boards. Run forward between the buses to the centre loading door and hold **B** beside it. Press **Enter** to skip the remaining preparation time.
4. Watch the red entrance markers on the map. Aim above the boards to hit exposed heads. The green crate behind your starting position replenishes ammunition and offers up to 35 health once per round.

![Aurora and the infected in Depot 03](docs/aurora.jpg)

*Staged in-game capture from Pre-Alpha 05. The menu illustration shows the art target. The game uses animated procedural models and generated texture sheets.*

## Settings

Open **Settings** on the title screen or press **P** during a run. Adjust sensitivity, aim speed, mouse smoothing, inversion, aim mode, camera bob, field of view, rain and reflections, render scale and frame limit. The Audio tab separates master, music and effects levels. Controls lets you reassign keyboard actions. The default bindings are below. Preferences use local browser storage when available and may reset when you open a new file.

**Content options** include Full (blood, wound marks and dismemberment), Blood only and Off. The original score *After the Last Departure* uses synthesized low strings and piano. The game contains sudden sounds and muzzle flashes.

## Controls

| Action | Input |
| --- | --- |
| Move and sprint | WASD and left Shift |
| Look, aim and fire | Mouse, hold right click to aim, left click to fire |
| Load shells | R. Fire to interrupt once a shell is available |
| Add boards or repair | Hold B at a loading door or side window |
| Use the locker or supply crate | E |
| Toggle flashlight | F |
| Buy upgrades during breaks | 1–4 on the number row |
| Start the next attack early | Enter |
| Pause and release mouse | P or Esc |
| Toggle FPS and frame times | V |

## What changes each round

| Round | Infected | Tactic |
| --- | --- | --- |
| 1 | 5 walkers, 1 drifter, 1 sprinter | Use corners to reload. Orange walkers move slowly. |
| 2 | 3 walkers, 4 runners, 1 drifter, 2 sprinters, 1 ripper | Sidestep when the blue runner commits to a lunge, or shoot to interrupt it. |
| 3 | 3 walkers, 6 runners, 2 breachers, 2 drifters, 2 sprinters, 1 ripper | Red breachers can destroy two boards per strike. Watch for runners exploiting the weaker entrances. |

The green-striped drifter weaves while approaching. White-hooded sprinters slip through openings quickly. The ripper has yellow shoulder strips and tears off single boards rapidly.

Each cleared round before the finale earns **two parts**. Each purchase costs one part and has two tiers. Unspent parts carry over. Press **1** for faster reloads, **2** for extra damage, **3** for an extra board at every entrance or **4** for faster boarding. The workbench closes after 25 seconds.

To practise later encounters, choose Round 2 or Round 3 in the Start menu. These shortcuts open at the preceding workbench.

## Night Dispatch

The glowing locker sits just ahead and to the right of spawn, marked in purple on the map. Use **E** within reach. One draw is free. Earn another ticket for every three kills. Each draw replaces the equipped weapon and gives a fresh supply of ammo. All ten cards are dealt before a new shuffle. Tickets and workbench parts are separate.

| Weapon | Action | Capacity |
| --- | --- | ---: |
| Yardmaster | Pump shotgun, individual shells | 6 |
| Switchback | Service pistol | 15 |
| Crown | Revolver with a swing-out cylinder | 6 |
| Relay | Rapid-fire submachine gun | 32 |
| Signal | Three-round bursts | 27 |
| Northstar | Lever-action rifle, single-round loading | 9 |
| Freight | Belt-fed machine gun | 72 |
| Overland | Scoped bolt-action rifle | 5 |
| Twin Pines | Break-action double barrel | 2 |
| Aurora | Animated energy rifle with chain hits on up to six targets, no camera kick, highest damage and fastest reload | 120 |

## Performance and limitations

The default frame rate follows the display. You can set a 60 or 120 FPS cap in Graphics. The target is 1920 × 1080 at 60 FPS with Rich rain and 100% render scale. A brief first-run hitch has appeared in testing. If frame times stay high, try Light rain, then reduce scale to 80%. The current test covers one map and three rounds. Progress lasts for the current run.

## Work on the game

Open `index.html` directly from an extracted checkout to play from source. Keep the files together.

| Path | Contents |
| --- | --- |
| `index.html` and `style.css` | Menu, controls and display settings |
| `game.js` | WebGL 2 renderer, shaders, audio, enemy behaviour, player controls and round logic |
| `assets/` | Menu artwork, surface materials and character textures |
| `viewmodels.js` | Ten weapon models and reload sequences |
| `score.js` | Original score, synthesized effects and weapon sounds |
| `settings.js` and `settings.css` | Settings menu and key mapping |
| `scripts/build.mjs` | Packs the code and artwork into a single offline file |

To regenerate the playable file with Node.js, run this from the repository root. No package installation is needed.

```sh
node scripts/build.mjs
```

The script writes `build/Last-Service-05.html` and prints its SHA-256 checksum. For the next playtest, increment the output filename in the script and commit the new build alongside the matching source. Keep the old filenames reserved for their original releases.

## Publish a pre-alpha

Push a new numbered file such as `build/Last-Service-06.html` to `main`. The [release workflow](.github/workflows/pre-alpha.yml) publishes it under **Releases** as a pre-release, attaches a SHA-256 checksum and verifies the downloaded HTML against the committed file. It skips existing tags. Use a new number for each update to a published build.

## Licence

See [LICENSE](LICENSE) for the GNU General Public License v3.0.
