# Gator Skater

A small 3D skateboarding game for the browser, in the spirit of Tony Hawk's Pro Skater. You are an alligator lying belly-down on a skateboard, loose in five compressed corners of the University of Florida and Gainesville.

It is an unofficial fan game, not affiliated with or endorsed by the University of Florida.

## Run it

There is no build step. Serve the folder with any static server and open `index.html`:

```sh
npm start        # http-server on port 8080
npm test         # physics, layout and reachability checks in Node
```

## Runs

Two minutes each. Pick a spot, then Free skate, opens any level with no clock, no goals and no gator catcher.

| Run | Where | What to do |
| --- | --- | --- |
| Library Run | Library West, Plaza of the Americas | 10 overdue books, spell GATOR, the library stairs, two score targets |
| Tower Run | Century Tower, Turlington Plaza | Spell UNIVERSITY, grind the yellow beams, the planter hop, a Death Roll, a score target |
| The Swamp | Ben Hill Griffin Stadium, inside and out | 10 footballs, 3 helmets, spell SWAMP, jump the uprights, an aisle rail, a score target |
| Norman Hall | Norman Hall, its Education Library, Opus Coffee and the courtyard oak | 10 books, 3 coffees, spell NORMAN, grind the oak, leap the Opus counter, a score target |
| Lake Alice | The lake, its boardwalks and the bat houses | 10 bats, spell ALICE, a broken span, the bat field fence, the fallen cypress, a score target |
| Florida Museum | Florida Museum of Natural History, inside and out | 10 butterflies, 3 megalodon teeth, spell FOSSIL, jump the jaws, grind the Titanoboa, a score target |

Buildings are simplified and much of the interiors is invented. The Norman oak fell in Hurricane Helene in September 2024; here it still stands.

### Animals with jobs

Roll up to an animal with a pink marker and talk to it. The run clock stops while a job's own clock runs. A finished job pays 3,000 points and 15 more seconds. A missed one can be tried again.

| Level | Animal | Job |
| --- | --- | --- |
| Library and Tower | Blue heron, raccoon, sandhill crane | Five fish; six pizza slices; the nest on top of the big ramp |
| The Swamp | Crows, the Big Gator | Six sets of keys; the top of the TV tower |
| Norman Hall | Grey squirrel, red-shouldered hawk | Six acorns; the nest on the scaffolding |
| Lake Alice | Free-tailed bat, turtle | Six moths; the far raft |
| Florida Museum | Armadillo, gopher tortoise | Five beetles; the welcome mat on the containers |

### Students, teachers and the gator catcher

Adult students and teachers walk, chat, read, drink coffee and sit about. Some run from the gator, some stare, some film it, and a good combo gets them cheering. They always jump clear: nobody can be hit.

The gator catcher patrols every timed run. Keep your speed up and jump when the pole comes out. If the snare lands, tap any trick button (or the red button) to break free within six seconds, or the run is over. Goals already finished still count; the score does not go on the board.

## Controls

| | Keyboard | Controller | Touch |
| --- | --- | --- | --- |
| Steer, kick harder, brake | Arrows or WASD | Left stick or D-pad | Left thumb |
| Ollie (hold, let go) | Space | A / ✕ | Ollie |
| Flip | J or Z | X / □ | Flip |
| Grab | K or X | B / ○ | Grab |
| Grind | L or C | Y / △ | Grind |
| Manual | Hold grind as you land | Same | Same |
| Death Roll (full meter, in the air) | V or I | Flip and grab together | The extra button |
| Spin | Steer, or Q and E | Stick, or the bumpers | Left thumb |
| Talk to an animal | T | Click a stick | Talk button |
| Break the snare | Tap Space or any trick key | Tap any trick button | Tap the red button |
| Pause | Esc or P | Start | Pause button |

Holding a direction with flip, grab or grind changes the trick.

## Files

- `js/world.js`: the collision world every level is built from (boxes, ramps, quarter pipes, rails, gaps, water, rooms).
- `js/maps/`: one file per level: its layout, and what it looks like.
- `js/skater.js`: physics, tricks and scoring.
- `js/runs.js`: runs, item positions, goals, saving. `js/jobs.js`: the animals and their jobs.
- `js/nav.js`, `js/crowd.js`, `js/officer.js`: where people can walk, what they do about the gator, and the gator catcher.
- `js/human.js`, `js/people.js`: the body everybody shares, and drawing and posing the whole crowd in two draw calls.
- `js/animals.js`, `js/cast.js`, `js/sculpt.js`: the animals, their markers, and the modelling tool behind them and the people.
- `js/scene.js`, `js/buildings.js`, `js/interiors.js`, `js/scenery.js`, `js/textures.js`, `js/batch.js`: everything else you see, all generated in code.
- `js/front.js`, `js/crew.js`: the title, spots, crew and how-to-skate screens, and everybody's story.
- `js/wear.js`: what years of wheels do to a campus: scuffs, stains, flaked paint, tags, flyers and the faded film look.
- `js/gator.js`: the alligator's mesh, skeleton and poses.
- `js/items.js`, `js/effects.js`, `js/camera.js`, `js/audio.js`, `js/input.js`, `js/hud.js`: what their names say.
- `js/main.js`: start-up, the frame loop and the resolution scaler.
- `css/`: the interface. `css/textures.css` and `img/` are generated by `tools/`, from the game's own renders.
- `tests/`: the skater, and for every level: button mashing, whether each item and hard spot can be reached, and whether the crowd stays unharmed. The world, skater, crowd and officer have no rendering in them, so all of it runs in Node.
- `vendor/`: three.js 0.187.0 (MIT), minified.
