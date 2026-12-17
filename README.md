# Last Service

**[Download Pre-Alpha 06](https://github.com/Demetri3/Last-Service/releases/download/pre-alpha-06/Last-Service-06.html)** · [Earlier playtests](https://github.com/Demetri3/Last-Service/releases)

Survive six rounds on the Ontario night line. A storm has cut power to the eastern plant, the diner is still lit and the last shuttle is running. Play solo in Chrome or Edge on a desktop with WebGL 2. Save the HTML file and open it locally. No installer, server or network connection is needed.

![Violet Café at night](docs/violet-cafe.jpg)

*Staged gameplay capture from the playable build. The title screen uses separate concept artwork.*

## Your first 35 seconds

1. Leave **Full run** selected and click **Enter depot**. Press **E** immediately for a free draw at Night Dispatch, or keep the Yardmaster pump.
2. You start with 750 points. Back up a few steps to the bus platform for the first trip west, or sprint toward a side gate to explore on foot. Hold **Tab** for the route. The workbench is ahead and left of spawn.
3. Hold **B** near a marked entrance to add boards. Aim above the planks at approaching infected. **Enter** skips the remaining prep time. A green crate near the central platform refills reserve ammo and restores up to 35 health once per round.
4. On clearing a round, use the 45-second break to explore, spend parts, board openings or reload. Your equipment and upgrades last for this run. Start a later round from the main menu for a shortcut with extra points and parts.

## Route N03

![Route map, starting purchases and stops](docs/route-n03.jpg)

Hold **Tab** to see the live route. The amber rectangle moves with the bus. It starts behind you, heads west, returns to Depot 03, heads east, then repeats. The first departure is after ten seconds. Later stops last seven seconds. Approach the amber platform and press **E** while the bus is there to depart early. You can look around and fire while riding. You automatically step off at the next stop.

| Stop | Access | What to find |
| --- | --- | --- |
| Violet Café, west | 500 points | Redline raises maximum health by 50. Look behind the neon canopy for the café and three wall buys across the district. |
| Depot 03, centre | Open | Workbench, Night Dispatch, aid crate, three wall buys and Quickdraw. Quickdraw shortens reload time by 33%. |
| Hydro Works, east | 750 points | Two wall buys and an enterable turbine hall. Activate the grid relay at the rear left, then spend 1,500 points at the Arc Press on the right. |

Each gate opens permanently for that run. The first ride into a locked district charges the same price and opens its gate. Travel is free once opened. Each opened district adds an infected entrance. Watch the red markers to spot breaches.

The Arc Press upgrades the equipped weapon with 90% more damage, 50% more capacity rounded up and a fresh ammo supply. The upgrade stays with that weapon if you draw it again. Question marks reveal wall buys as you approach. Buy a weapon with **E**, or refill its reserve for half price while holding it. Purchases and draws replace your current weapon.

## Controls

| Action | Default |
| --- | --- |
| Move and sprint | WASD and left Shift |
| Toggle crouch | C |
| Slide | Hold W and left Shift, then tap C. The slide follows the initial heading. |
| Look, aim and fire | Mouse, right button to aim, left button or Space to fire |
| Reload | R. Fire interrupts single-round loading once ammunition is available. |
| Board or repair | Hold B at an entrance |
| Interact or close workbench | E |
| Show route | Hold Tab |
| Flashlight | F |
| Pause and release mouse | P or Esc |
| Performance display | V |
| Skip prep or break | Enter |
| Upgrade with parts during a break | 1–4 |
| Buy stats at the workbench | 1–6 |

## Points, parts and tickets

Earn 10 points per nonlethal hit, 90 per kill, 130 for a headshot kill or 15 for each fitted board. The stat workbench takes 300 points for tier one and 600 for tier two. **Time keeps moving while you shop.** Press E or walk away to close the bench.

| Key | Stat | Effect per tier |
| --- | --- | --- |
| 1 | Vitality | +25 maximum health |
| 2 | Stride | +12% move speed |
| 3 | Handling | −24% recoil |
| 4 | Traction | Longer slide and shorter recovery |
| 5 | Satchel | +40% reserve capacity on refill |
| 6 | Recovery | Regenerate 3 HP per second after six seconds without damage |

Each break gives **two parts**. Spend one part per tier outside the bench with **1** for faster reloads, **2** for more damage, **3** for an extra board at every opening or **4** for faster repairs. Unspent parts carry over.

Night Dispatch gives a free first draw and one ticket for every three kills. With no ticket, a draw costs 450 points. The locker deals all ten weapons in random order before reshuffling.

## Weapons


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

## Settings and performance

Open **Settings** before a run or from the pause screen. Adjust aim, mouse smoothing, keyboard bindings, camera motion, render scale, reflections and injury effects. Volume controls separate master, rain, ambience and sound effects. The previous piano score has been replaced by quiet, non-melodic horror ambience. Shelter and bus travel muffle rain. Weapon sounds are synthesized, with timed mechanical layers. Reloads and hand movement use procedural animation.

The target is 1080p at 60 FPS. The default frame rate follows the display. Press V to check local frame times. For slower machines, select Light rain and lower render scale. A brief startup hitch is possible. This pre-alpha includes flashes, sudden sounds and optional blood and dismemberment. Preferences use browser storage and can reset when opening a new version.

## Work on the game

Open `index.html` directly from an extracted checkout to play from source. Keep the files together.

| Path | Contents |
| --- | --- |
| `index.html` and `style.css` | Menu, controls and display settings |
| `game.js` | WebGL 2 renderer, shaders, audio, enemy behaviour, player controls and round logic |
| `route.js` and `districts.js` | Transit, weather, purchases, stat upgrades and district scenery |
| `assets/` | Menu artwork, surface materials and character textures |
| `viewmodels.js` | Ten weapon models and reload sequences |
| `score.js` | Original ambience, rain, interaction and weapon sounds |
| `settings.js` and `settings.css` | Settings menu and key mapping |
| `scripts/build.mjs` | Packs the code and artwork into a single offline file |

To regenerate the playable file with Node.js, run this from the repository root. No package installation is needed.

```sh
node scripts/build.mjs
```

The script writes `build/Last-Service-06.html` and prints its SHA-256 checksum. For the next playtest, increment the output filename in the script and commit the new build alongside the matching source. Keep the old filenames reserved for their original releases.

Optional regression check with Playwright and Chrome installed — run `node scripts/check06.cjs` to exercise the offline release, route access, all weapons, purchases and six rounds.

## Publish a pre-alpha

Push a new numbered file such as `build/Last-Service-07.html` to `main`. The [release workflow](.github/workflows/pre-alpha.yml) publishes it under **Releases** as a pre-release, attaches a SHA-256 checksum and verifies the downloaded HTML against the committed file. It skips existing tags. Use a new number for each update to a published build.

## Licence

See [LICENSE](LICENSE) for the GNU General Public License v3.0.
