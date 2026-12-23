# Gator Skater

A small 3D skateboarding game for the browser, in the spirit of Tony Hawk's Pro Skater. You are an alligator lying belly-down on a skateboard, loose in eight compressed corners of the University of Florida and Gainesville.

It is an unofficial fan game, not affiliated with or endorsed by the University of Florida.

## Run it

There is no build step. Serve the folder with any static server and open `index.html`:

```sh
npm start        # http-server on port 8080
npm test         # physics, layout and reachability checks in Node
```

## Runs

Two minutes each. Choosing a spot and then Free skate opens any level with no clock, no goals and no gator catcher.

| Run | Where | What to do |
| --- | --- | --- |
| Library Run | Library West, Plaza of the Americas | 10 overdue books, spell GATOR, the library stairs, two score targets |
| Tower Run | Century Tower, Turlington Plaza | Spell UNIVERSITY, grind the yellow beams, the planter hop, a Death Roll, a score target |
| The Swamp | Ben Hill Griffin Stadium, inside and out | 10 footballs, 3 helmets, spell SWAMP, jump the uprights, an aisle rail, a score target |
| Norman Hall | Norman Hall, its Education Library, Opus Coffee and the courtyard oak | 10 books, 3 coffees, spell NORMAN, grind the oak, leap the Opus counter, a score target |
| Lake Alice | The lake, its boardwalks and the bat houses | 10 bats, spell ALICE, a broken span, the bat field fence, the fallen cypress, a score target |
| Florida Museum | Florida Museum of Natural History, inside and out | 10 butterflies, 3 megalodon teeth, spell FOSSIL, jump the jaws, grind the Titanoboa, a score target |
| The Sewers | Under everything: half pipes, slime and pipes, full of skating reptiles | 8 rubber ducks, spell SEWER, jump the green pool, grind the Big Root and a canal pipe, a score target |
| Depot Park | The old rail depot, the big pond and its boardwalk | 10 railroad lanterns, spell TRAIN, the broken boardwalk, the Fallen Pine, boxcar to caboose, a score target |
| Possum Creek | Possum Creek Skatepark on jam night | Beat four animal rivals, 8 boxes of popcorn, spell POSSUM, the six set, a Hubba Ledge, a score target |

Every level is its own run, and they are joined up. Manholes and pipes lead to and from the Sewers, and holes in fences lead to the level next door. Using one banks the score and starts the next level. The world map on the title screen shows them all.

Buildings are simplified, distances are squeezed, and much of the interiors is invented. So are the bleachers at Possum Creek. The Norman oak fell in Hurricane Helene in September 2024; here it still stands.

### Animals with jobs

Roll up to an animal with a pink marker and talk to it. The run clock stops while a job's own clock runs. A finished job pays 3,000 points and 15 more seconds. A missed one can be tried again.

| Level | Animal | Job |
| --- | --- | --- |
| Library and Tower | Blue heron, raccoon, sandhill crane | Five fish; six pizza slices; the nest on top of the big ramp |
| The Swamp | Crows, the Big Gator | Six sets of keys; the top of the TV tower |
| Norman Hall | Grey squirrel, red-shouldered hawk | Six acorns; the nest on the scaffolding |
| Lake Alice | Free-tailed bat, turtle | Six moths; the far raft |
| Florida Museum | Armadillo, gopher tortoise | Five beetles; the welcome mat on the containers |
| The Sewers | Sewer rat, pale gator | Five lost rings; the sunny ledge |
| Depot Park | River otter, roseate spoonbill | The far dock; five shrimp |
| Possum Creek | Old possum, barred owl | The judges' deck; five scorecards |

### Students, teachers and the gator catcher

Adult students and teachers walk, chat, read, drink coffee and sit about. Others come through fast on bicycles, electric scooters and skateboards: they swerve if they can, and if they cannot, everybody takes a tumble and gets up again. Some run from the gator, some stare, some film it, and a good combo gets them cheering. They always jump clear: nobody can be hit.

The gator catcher patrols every timed run except the skate jam. Keep your speed up and jump when the pole comes out. If the snare lands, tap any trick button (or the red button) to break free within six seconds, or the run is over. Goals already finished still count; the score does not go on the board.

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
| Talk to an animal, use a manhole or other way out | T | X / □ | Flip, which turns into Talk or Go |
| Break the snare | Tap Space or any trick key | Tap any trick button | Tap the red button |
| Pause | Esc or P | Start | Pause button |

Holding a direction with flip, grab or grind changes the trick. The gator kicks itself along; push up to kick harder. Steer all the way over and its tail digs in for a tighter turn. Brake while turning at speed to slide round. Ollie pressed just before landing still counts. Land lined up with the way you are travelling for a little extra speed; land crooked and you lose some. After a fall, press Ollie to get up sooner.

## Files

- `js/ways.js`: the doors between levels, and the world map.
- `js/contest.js`, `js/fans.js`: the skate jam and its crowd. `js/riders.js`, `js/rides.js`: other animals that skate.
- `js/world.js`: the collision world every level is built from (boxes, ramps, quarter pipes, rails, gaps, water, rooms).
- `js/maps/`: one file per level: its layout, and what it looks like.
- `js/skater.js`: physics, tricks and scoring.
- `js/runs.js`: runs, item positions, goals, saving. `js/jobs.js`: the animals and their jobs.
- `js/traffic.js`, `js/wheels.js`: the students on bicycles, scooters and skateboards: where they ride, and what they ride.
- `js/nav.js`, `js/crowd.js`, `js/officer.js`: where people can walk, what they do about the gator, and the gator catcher.
- `js/human.js`, `js/people.js`: the body and the wardrobe, and drawing, posing and painting the faces of the whole crowd in two draw calls.
- `js/animals.js`, `js/cast.js`, `js/sculpt.js`: the animals, their markers, and the modelling tool behind them and the people.
- `js/scene.js`, `js/buildings.js`, `js/interiors.js`, `js/scenery.js`, `js/textures.js`, `js/batch.js`: everything else you see, all generated in code.
- `js/front.js`, `js/crew.js`: the title, spots, crew and how-to-skate screens, and everybody's story.
- `js/wear.js`: what years of wheels do to a campus: scuffs, stains, flaked paint, tags, flyers and the faded film look.
- `js/gator.js`, `js/hide.js`, `js/board.js`: the alligator's skeleton, poses and moods; its skin, plates, teeth and eyes; and its skateboard.
- `js/pelt.js`: the scales, fur and feathers of the other animals.
- `js/post.js`, `js/water.js`: light, haze and film finish; water.
- `js/items.js`, `js/effects.js`, `js/camera.js`, `js/input.js`, `js/hud.js`: what their names say.
- `js/audio.js`, `js/sounds.js`, `js/ambience.js`: the mixing desk; a recipe for every sound effect; wheels, grinds and the background of each level. No recordings, all of it synthesised.
- `music/`: the songs. `SOUNDTRACK.md` lists them, and `js/audio.js` says what plays where.
- `js/main.js`: start-up, the frame loop and the resolution scaler.
- `css/`: the interface. `css/textures.css` and `img/` are generated by `tools/`, from the game's own renders.
- `video/`: three one-minute trailers, filmed in the game and cut to its own songs: `trailer` (how the gator got a skateboard, Lake Alice), `one-shot-left` (jam night, Possum Creek) and `overdue` (a bad day for the library).
- `tests/`: the skater, and for every level: button mashing, whether each item and hard spot can be reached, and whether the crowd stays unharmed; and that everything the game reports has a sound. The world, skater, crowd and officer have no rendering in them, so all of it runs in Node.
- `vendor/`: three.js 0.187.0 (MIT), minified.
