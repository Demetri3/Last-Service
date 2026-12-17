# Last Service

A single-player, first-person zombie survival prototype set in a rain-soaked Ontario bus depot. Hold three loading doors and two windows through three rounds. Between attacks, decide whether to spend your parts on the shotgun or the barricades.

**[Download Pre-Alpha 03 for desktop](https://github.com/Demetri3/Last-Service/releases/download/pre-alpha-03/Last-Service-03.html)** · [All playable builds](https://github.com/Demetri3/Last-Service/releases)

## Play Depot 03

1. Save the linked HTML file and open it in Chrome or Edge with graphics acceleration enabled. The game runs offline. If the browser displays source code, save the page as `Last-Service-03.html` or extract the repository ZIP and open the file inside `build`.
2. Leave **Start** set to **Full run** and click **Enter Depot**. Click inside the game if the mouse is free.
3. Use the opening 18 seconds to add boards. Run forward between the buses to the centre loading door and hold **B** beside it. Press **Enter** to skip the remaining preparation time.
4. Watch the red entrance markers on the map. Aim above the boards to hit exposed heads. The green crate behind your starting position replenishes ammunition and offers up to 35 health once per round.

![Playtest 03 gameplay showing a breacher at the loading doors and a runner approaching from the right](docs/round-3.jpg)

*Round 3 in the playable prototype. The characters, shotgun and scenery use temporary geometry. The menu illustration shows the intended art direction.*

## Controls

| Action | Input |
| --- | --- |
| Move and sprint | WASD and left Shift |
| Look, aim and fire | Mouse, hold right click to aim, left click to fire |
| Load shells | R. Fire to interrupt once a shell is available |
| Add boards or repair | Hold B at a loading door or side window |
| Use the supply crate | E |
| Toggle flashlight | F |
| Buy upgrades during breaks | 1–4 on the number row |
| Start the next attack early | Enter |
| Pause and release mouse | P or Esc |
| Toggle FPS and frame times | V |

## What changes each round

| Round | Infected | Tactic |
| --- | --- | --- |
| 1 | 7 walkers | Use corners to reload. Orange walkers move slowly. |
| 2 | 7 walkers, 4 runners | Sidestep when the blue runner commits to a lunge, or shoot to interrupt it. |
| 3 | 7 walkers, 6 runners, 3 breachers | Red breachers can destroy two boards per strike. Watch for runners exploiting the weaker entrances. |

Each cleared round before the finale earns **two parts**. Each purchase costs one part and has two tiers. Unspent parts carry over. Press **1** for faster reloads, **2** for extra damage, **3** for an extra board at every entrance or **4** for faster boarding. The workbench closes after 25 seconds.

To practise later encounters, choose Round 2 or Round 3 in the Start menu. These shortcuts open at the preceding workbench.

## Performance and limitations

The target is 1920 × 1080 at 60 FPS with Rich rain and 100% render scale. A brief first-run hitch has appeared in testing. If frame times stay high, try Light rain, then reduce scale to 80%. The current test covers one map and three rounds. Progress lasts for the current run.

## Work on the game

Open `index.html` directly from an extracted checkout to play from source. Keep the files together.

| Path | Contents |
| --- | --- |
| `index.html` and `style.css` | Menu, controls and display settings |
| `game.js` | WebGL 2 renderer, shaders, audio, enemy behaviour, player controls and round logic |
| `assets/depot.png` | Menu artwork |
| `scripts/build.mjs` | Packs the code and artwork into a single offline file |

To regenerate the playable file with Node.js, run this from the repository root. No package installation is needed.

```sh
node scripts/build.mjs
```

The script writes `build/Last-Service-03.html` and prints its SHA-256 checksum. For the next playtest, increment the output filename in the script and commit the new build alongside the matching source. Keep the old filenames reserved for their original releases.

## Publish a pre-alpha

Push a new numbered file such as `build/Last-Service-04.html` to `main`. The [release workflow](.github/workflows/pre-alpha.yml) publishes it under **Releases** as a pre-release, attaches a SHA-256 checksum and verifies the downloaded HTML against the committed file. It skips existing tags. Use a new number for each update to a published build.

## Licence

See [LICENSE](LICENSE) for the GNU General Public License v3.0.
