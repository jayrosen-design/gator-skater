# Gator Skater

![The title screen: the alligator leaps over its skateboard in front of Library West](docs/title.webp)

A small 3D skateboarding game for the browser, in the spirit of Tony Hawk's Pro Skater. You are an alligator lying belly-down on a skateboard, loose in eight compressed corners of the University of Florida and Gainesville. Or you are one of ten other locals, or a gator you put together yourself.

Made by [jayrosen-design](https://github.com/jayrosen-design). It is an unofficial fan game, not affiliated with or endorsed by the University of Florida.

## Trailers

One minute each, filmed in the game and cut to its own songs. These are silent previews: click one for the whole trailer, with sound.

| [![Everybody Rides: the skaters jump in the garage, then a gator tries on new heads and arms](docs/trailer-everybody-rides.webp)](video/everybody-rides.mp4) | [![From the Lake: the gator bites a skateboard out of Lake Alice](docs/trailer-from-the-lake.webp)](video/trailer.mp4) |
| :---: | :---: |
| **[Everybody Rides](video/everybody-rides.mp4)**<br>The other skaters, and how to build your own | **[From the Lake](video/trailer.mp4)**<br>How the gator got a skateboard |
| [![One Shot Left: the gator flips over the bowl at Possum Creek](docs/trailer-one-shot-left.webp)](video/one-shot-left.mp4) | [![Overdue: the gator jumps a cyclist and scatters a stack of library books](docs/trailer-overdue.webp)](video/overdue.mp4) |
| **[One Shot Left](video/one-shot-left.mp4)**<br>Jam night at Possum Creek | **[Overdue](video/overdue.mp4)**<br>A bad day for the library |

*Everybody Rides* shows the levels as they are now, the other three as they were before the latest rebuild.

## Screenshots

One from each of the eight places, during a run.

| ![The gator grabs its board in the air above the library stairs, with Century Tower ahead](docs/play-library.webp) | ![Tiny, the biggest gator, flies between the goalposts at the stadium](docs/play-stadium.webp) |
| :---: | :---: |
| **Library West.** Off the top of the stairs | **The Swamp.** Tiny, over the crossbar |
| ![The gator grinds a limb of the Norman oak while two students shout](docs/play-norman.webp) | ![Shell Shock the turtle grinds a fallen cypress across Lake Alice](docs/play-lake.webp) |
| **Norman Hall.** Down a limb of the Norman oak | **Lake Alice.** Shell Shock on the Fallen Cypress |
| ![The gator jumps through the jaws of a megalodon](docs/play-museum.webp) | ![Iggy the iguana grinds a root above a green pool in the sewers](docs/play-sewers.webp) |
| **Florida Museum.** Into the jaws | **The Sewers.** Iggy on the Big Root |
| ![Awesome Possum grinds a fallen pine across the pond, with the old depot ahead](docs/play-depot.webp) | ![The gator leaves the ramp in front of a full grandstand and the jam's scoreboard](docs/play-jam.webp) |
| **Depot Park.** Awesome Possum on the Fallen Pine | **Possum Creek.** Jam night, in front of the stands |

## Run it

There is no build step. Serve the folder with any static server and open `index.html`:

```sh
npm start        # http-server on port 8080
npm test         # physics, layout and reachability checks in Node
```

## How a run plays

```mermaid
flowchart TB
  spot([Pick a spot]) --> skate(["<b>Skate</b><br/>three minutes on the clock"])
  skate <--> combo["<b>Build a combo</b><br/>land it: points × tricks<br/>fall: all of it lost"]
  skate <--> find["<b>Find things</b><br/>books, letters, bats:<br/>250 points each"]
  skate <--> job["<b>Help an animal</b><br/>the run clock waits:<br/>3,000 points,<br/>15 more seconds"]
  skate <--> snare["<b>Dodge the catcher</b><br/>if snared, tap free:<br/>1,000 points"]
  find ~~~ door
  job ~~~ results
  skate -->|time is up| results(["<b>Results</b><br/>goals stay crossed off,<br/>best score is saved"])
  snare -->|"six seconds, not free"| results
  skate -->|a way out| door(["<b>Next level</b><br/>by manhole or hole in a fence:<br/>score banked, new run starts"])
  results --> spot
```

## Skaters

Twelve to choose from, each with a story, a size and a way of riding: speed, push, turn, pop, spin and balance. They fall over differently, too. The possum plays dead, the turtle spins in its shell and the snake ends up in a knot. Pick somebody who already skates in a level, and The Gator takes their place there.

| <img src="img/skater-gator.webp" height="72" alt=""><br>The Gator | <img src="img/skater-chomp.webp" height="72" alt=""><br>Lil Chomp | <img src="img/skater-drainpipe.webp" height="72" alt=""><br>Drainpipe | <img src="img/skater-tiny.webp" height="72" alt=""><br>Tiny | <img src="img/skater-duchess.webp" height="72" alt=""><br>Duchess | <img src="img/skater-red.webp" height="72" alt=""><br>Big Red |
| :---: | :---: | :---: | :---: | :---: | :---: |
| <img src="img/skater-possum.webp" height="72" alt=""><br>Awesome Possum | <img src="img/skater-turtle.webp" height="72" alt=""><br>Shell Shock | <img src="img/skater-armadillo.webp" height="72" alt=""><br>Dillo | <img src="img/skater-iguana.webp" height="72" alt=""><br>Iggy | <img src="img/skater-snake.webp" height="72" alt=""><br>Noodle | <img src="img/skater-mine.webp" height="72" alt=""><br>Your gator |

![Picking a skater: The Gator in the garage, with its handling, size and story](docs/skaters.webp)

### Create a Gator Skater

![Create a Gator Skater: a tiger-striped gator with crab claws, high tops, a mohawk and bat wings](docs/create-a-gator.webp)

Build a gator in the garage and skate as it in every level. Parts change on the live model as you go through them, *Surprise me* picks everything, and the name goes on the underside of the board. There are 7.6 billion ways to put one together.

| Part | Choices |
| --- | --- |
| Head, body, arms, legs | 8, 7, 7, 7 |
| Size, from Hatchling to Monster | 5 |
| Hide | 12 |
| Hat, face, neck, back | 10, 8, 8, 8 |
| Board | 9 |

Size changes how a gator rides: small ones are quick to push, turn and spin, big ones are faster and keep their balance better.

## Runs

| ![Library Run](img/library.webp) | ![Tower Run](img/tower.webp) | ![The Swamp](img/stadium.webp) |
| :---: | :---: | :---: |
| Library Run | Tower Run | The Swamp |
| ![Norman Hall](img/norman.webp) | ![Lake Alice](img/lake.webp) | ![Florida Museum](img/museum.webp) |
| Norman Hall | Lake Alice | Florida Museum |
| ![The Sewers](img/sewers.webp) | ![Depot Park](img/depot.webp) | ![Possum Creek](img/jam.webp) |
| The Sewers | Depot Park | Possum Creek |

Three minutes each. Choosing a spot and then Free skate opens any level with no clock, no goals and no gator catcher.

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

![The world map: eight places joined by holes in fences and sewer pipes](docs/world-map.webp)

Buildings are simplified, distances are squeezed, and much of the interiors is invented. So are the bleachers at Possum Creek. The Norman oak fell in Hurricane Helene in September 2024; here it still stands.

### Animals with jobs

Roll up to an animal with a pink marker and talk to it. The run clock stops while a job's own clock runs. A finished job pays 3,000 points and 15 more seconds. A missed one can be tried again.

![The blue heron offers a job: fetch five fish in 55 seconds](docs/heron-job.webp)

| Level | | Animal | Job |
| --- | --- | --- | --- |
| Library and Tower | <img src="img/heron.webp" height="56" alt="Blue heron"> <img src="img/raccoon.webp" height="56" alt="Raccoon"> <img src="img/crane.webp" height="56" alt="Sandhill crane"> | Blue heron, raccoon, sandhill crane | Five fish; six pizza slices; the nest on top of the big ramp |
| The Swamp | <img src="img/crows.webp" height="56" alt="Crows"> <img src="img/elder.webp" height="56" alt="The Big Gator"> | Crows, the Big Gator | Six sets of keys; the top of the TV tower |
| Norman Hall | <img src="img/squirrel.webp" height="56" alt="Grey squirrel"> <img src="img/hawk.webp" height="56" alt="Red-shouldered hawk"> | Grey squirrel, red-shouldered hawk | Six acorns; the nest on the scaffolding |
| Lake Alice | <img src="img/bat.webp" height="56" alt="Free-tailed bat"> <img src="img/turtle.webp" height="56" alt="Turtle"> | Free-tailed bat, turtle | Six moths; the far raft |
| Florida Museum | <img src="img/armadillo.webp" height="56" alt="Armadillo"> <img src="img/tortoise.webp" height="56" alt="Gopher tortoise"> | Armadillo, gopher tortoise | Five beetles; the welcome mat on the containers |
| The Sewers | <img src="img/rat.webp" height="56" alt="Sewer rat"> <img src="img/pale.webp" height="56" alt="Pale gator"> | Sewer rat, pale gator | Five lost rings; the sunny ledge |
| Depot Park | <img src="img/otter.webp" height="56" alt="River otter"> <img src="img/spoonbill.webp" height="56" alt="Roseate spoonbill"> | River otter, roseate spoonbill | The far dock; five shrimp |
| Possum Creek | <img src="img/possum.webp" height="56" alt="Old possum"> <img src="img/owl.webp" height="56" alt="Barred owl"> | Old possum, barred owl | The judges' deck; five scorecards |

### Students, teachers and the gator catcher

Adult students and teachers walk, chat, read, drink coffee and sit about. Others come through fast on bicycles, electric scooters and skateboards: they swerve if they can, and if they cannot, everybody takes a tumble and gets up again. Some run from the gator, some stare, some film it, and a good combo gets them cheering. Anyone on foot always jumps clear, so they cannot be hit.

| ![Students on a bicycle and electric scooters ride at the gator](docs/students-on-wheels.webp) | ![The gator catcher runs after the gator with a pole snare](docs/gator-catcher.webp) |
| --- | --- |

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

![On a phone: a thumb stick on the left, and Ollie, Flip, Grab and Grind on the right](docs/play-phone.webp)

Holding a direction with flip, grab or grind changes the trick. The gator kicks itself along; push up to kick harder. Pull down to brake, turning or not: it stays stopped until you steer, push up or jump. Steer all the way over and its tail digs in for a tighter turn. Brake while turning at speed to slide round. Ollie pressed just before landing still counts. Let go of a spin late and the gator still squares itself up as it comes down. Land lined up with the way you are travelling for a little extra speed; land crooked and you lose some. After a fall, press Ollie to get up sooner.

## How it is built

Plain JavaScript modules and three.js, with no framework and no build step. `js/main.js` holds one `Game` object, which owns everything else and runs the frame loop.

```mermaid
flowchart TB
  player([Keys, controller or touch]) --> input["<b>Input</b><br/>input.js"]
  input --> game["<b>Game</b><br/>main.js"]
  game <-->|"moves them on, hears what happened"| rules

  subgraph rules["Rules: no drawing, tested in Node"]
    direction TB
    run["<b>The run</b><br/>runs.js, jobs.js, contest.js<br/>goals and best scores<br/>are kept in the browser"]
    others["<b>Everybody else</b><br/>nav.js, crowd.js,<br/>traffic.js, officer.js,<br/>riders.js"]
    skater["<b>The player</b><br/>physics, tricks, score<br/>skater.js, roster.js"]
    world[("<b>The collision world</b><br/>world.js,<br/>laid out by maps/")]
    run --> skater
    others --> skater
    others --> world
    skater --> world
  end

  rules -->|"level layout, drawn once as it loads"| out
  game -->|every frame, and on every event| out
  subgraph out["What you see and hear"]
    direction TB
    scene["<b>The level</b><br/>scene.js, buildings.js,<br/>interiors.js, scenery.js,<br/>water.js, wear.js, sky.js"]
    cast["<b>Characters and items</b><br/>player.js, gator.js, critter.js,<br/>people.js, wheels.js, cast.js,<br/>rides.js, items.js, effects.js"]
    lens["<b>Light, camera and film finish</b><br/>light.js, mirror.js,<br/>camera.js, post.js"]
    menus["<b>Interface</b><br/>hud.js, front.js,<br/>studio.js, crew.js, css/"]
    sound["<b>Sound</b><br/>audio.js, sounds.js,<br/>ambience.js, music/"]
    scene --> lens
    cast --> lens
  end
```

- **The rules never draw.** The world, the gator, the crowd, the traffic, the rivals and the gator catcher are plain numbers, so the tests ride every level in Node with no browser.
- **News travels as events.** When something happens, the rules report it, for instance `{ type: 'land' }`. `Game.react` passes it on to the sound, the interface, the crowd, the dust and the camera, so the physics needs to know about none of them.
- **A level is a layout and its dressing, both in `js/maps/`.** In a level's own file, `build()` lays out boxes, ramps, rails and water, which the physics rides on and `scene.js` draws. The files beside it named `-dress` add what is only there to be looked at.
- **Everybody rides by the same rules.** A skater is a row in `roster.js`: a model, a size and six handling numbers. `player.js` builds it, for the run and for the garage alike.

### One frame

```mermaid
flowchart TB
  start([The browser asks for a frame]) --> poll["Adjust the resolution,<br/>read the controls"]
  poll --> mode{What is going on?}
  mode -->|"loading, or a menu page covers the view"| skip([Draw nothing])
  mode -->|a run| physics["Physics, in steps of 1/120 second<br/>(in the snare: count the taps)"]
  physics --> check["Check items, the job and goals"]
  check --> react["React to each event:<br/>sound, interface, crowd, dust, shake"]
  react --> others["Everybody else moves:<br/>crowd, traffic, riders, gator catcher"]
  mode -->|title or results| others
  others --> camera["Dust, water, light, rolling sounds,<br/>camera, score display"]
  camera --> pose["Pose the people and animals"]
  mode -->|talking to an animal| pose
  pose --> draw["Draw it"]
  mode -->|paused| draw
  draw --> start
```

The physics takes the same small steps whatever the screen does, so a phone and a fast desktop get the same skating. What they do not get is the same picture: phones and small computers go without the film finish, the reflections and the finest grain. On a computer that cannot keep up, reflections and motion blur go first, then sunbeams and soft shadows, then the rest of the film finish. Below 20 frames a second the game slows down rather than skipping ahead.

## Files

- `js/ways.js`: the doors between levels, and the world map.
- `js/contest.js`, `js/fans.js`: the skate jam and its crowd. `js/riders.js`, `js/rides.js`: other animals that skate.
- `js/world.js`: the collision world every level is built from (boxes, ramps, quarter pipes, rails, gaps, water, rooms).
- `js/maps/`: each level's layout, and beside it the `-dress` files with what it looks like. `edges.js`, `pour.js`, `placards.js`, `sheet.js` and `indoor-dress.js` hold what several levels share: water's edges, poured concrete, signs and posters, and rooms.
- `js/skater.js`: physics, tricks and scoring.
- `js/roster.js`, `js/player.js`: the twelve skaters and how each one handles; building whoever was picked.
- `js/parts.js`, `js/shapes.js`, `js/gear.js`: everything a created gator can be made of: the choices, the bodies and the accessories.
- `js/critter.js`, `js/limbs.js`, `js/coil.js`, `js/talk.js`: how the animals ride, push, slam and look about; the snake; and who says what to whom.
- `js/studio.js`: the garage behind the skater pages.
- `js/runs.js`: runs, item positions, goals, saving. `js/jobs.js`: the animals and their jobs.
- `js/traffic.js`, `js/wheels.js`: the students on bicycles, scooters and skateboards: where they ride, and what they ride.
- `js/nav.js`, `js/crowd.js`, `js/officer.js`: where people can walk, what they do about the gator, and the gator catcher.
- `js/human.js`, `js/people.js`: the body and the wardrobe, and drawing, posing and painting the faces of the whole crowd in two draw calls.
- `js/animals.js`, `js/cast.js`, `js/sculpt.js`: the animals, their markers, and the modelling tool behind them and the people.
- `js/scene.js`, `js/buildings.js`, `js/interiors.js`, `js/scenery.js`, `js/textures.js`, `js/batch.js`: everything else you see, all generated in code.
- `js/masonry.js`, `js/paving.js`, `js/ground.js`, `js/horizon.js`: brick walls and paving laid brick by brick, so that none of it repeats; the kinds of ground and how each one sounds; and the buildings beyond the edge of a level.
- `js/front.js`, `js/crew.js`: the title, spots, skaters, crew and how-to-skate screens, and everybody's story.
- `js/wear.js`: what years of wheels do to a campus: scuffs, stains, flaked paint, tags, flyers and the faded film look.
- `js/gator.js`, `js/hide.js`, `js/board.js`: the alligator's skeleton, poses and moods; its skin, plates, teeth and eyes; and its skateboard.
- `js/critters.js`: the models for the animals of the Sewers, Depot Park and Possum Creek. `js/pelt.js`: the scales, fur and feathers of the other animals.
- `js/sky.js`, `js/light.js`: a high dynamic range sky with real volumes of cloud, which also lights the level; shadows that blur with distance, and light that passes through skin, ears and leaves.
- `js/relief.js`, `js/mirror.js`, `js/water.js`: the finest grain of every surface, for its bumps and its shine; the level upside down, for lakes, puddles and polished floors; water.
- `js/post.js`: the film finish: shade in corners, sunbeams in the haze, motion blur, bloom and each level's own color grade.
- `js/items.js`, `js/effects.js`, `js/camera.js`, `js/input.js`, `js/hud.js`: what their names say.
- `js/audio.js`, `js/sounds.js`, `js/ambience.js`: the mixing desk; a recipe for every sound effect; wheels, grinds and the background of each level. No recordings, all of it synthesised.
- `music/`: the songs. `SOUNDTRACK.md` lists them, and `js/audio.js` says what plays where.
- `js/main.js`: start-up, the frame loop, and the scaler that gives up effects, then resolution, when frames run long.
- `css/`: the interface. `css/textures.css` and `img/` are generated by `tools/`, from the game's own renders.
- `video/`: four one-minute trailers, filmed in the game and cut to its own songs: `everybody-rides` (the skaters and Create a Gator Skater), `trailer` (how the gator got a skateboard, Lake Alice), `one-shot-left` (jam night, Possum Creek) and `overdue` (a bad day for the library).
- `docs/`: the pictures in this README that the game itself does not use, and the moving previews of the trailers.
- `tests/`: the skater, every playable character and part, the camera, and for every level: button mashing, whether each item and hard spot can be reached, whether anybody rolls into water without jumping, and whether the crowd stays unharmed; that everything the game reports has a sound; and the arithmetic behind the noise, the reflections and the particles. The world, skater, crowd and officer have no rendering in them, so all of it runs in Node.
- `vendor/`: three.js 0.187.0 (MIT), minified.
