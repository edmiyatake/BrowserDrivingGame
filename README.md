# City Racer

A top-down browser driving game built with vanilla HTML, CSS, and JavaScript. Created as the student project for **AI Builders**, a class where students learn to generate, read, and maintain AI-written code by shipping a real game from scratch.

![Game preview — a top-down city with a gold car, minimap, speedometer, and wanted stars HUD]()

---

## About the Class

AI Builders is a project-based course that teaches students how to work with AI-generated code. Rather than just prompting an AI and moving on, students learn to:

- Read and understand code they did not write
- Identify what each file and function is responsible for
- Make intentional modifications and additions
- Debug when something breaks
- Build on a working foundation rather than starting from scratch

City Racer is the vehicle for all of that. Students start with the base game and extend it throughout the course.

---

## Getting Started

No build tools or dependencies required. Just open the project in a browser.

1. Clone or download this repository
2. Open `index.html` in any modern browser
3. Press **Start Game** and drive

```
city-racer/
├── index.html   # Structure and HUD elements
├── style.css    # All visual styling
├── game.js      # Game logic, rendering, and input
└── README.md
```

---

## Controls

| Key | Action |
|-----|--------|
| `W` | Accelerate |
| `S` | Brake |
| `A` | Steer left |
| `D` | Steer right |
| `Space` | Boost |

---

## Features

- Scrolling city map with roads, intersections, parks, and buildings
- 18 roaming traffic cars with bounce-back collision
- 25 collectible coins that respawn when all are picked up
- Boost mechanic with a fuel bar that drains and recharges
- GTA-style wanted star system that increases on collisions
- Minimap showing roads, coins, and your position
- Speedometer HUD
- Off-road speed penalty

---

## How the Code is Organized

The game is split into three files to make it easier to find and modify specific things.

**`index.html`** defines the page structure: the canvas element, the HUD overlay, and the title and game-over screens. If you want to add a new UI element, this is where it goes.

**`style.css`** controls every visual detail outside the canvas: HUD positioning, fonts, colors, button styles, and the overlay screens. Changing the look of the interface starts here.

**`game.js`** contains all the game logic. It is organized into clearly labeled sections:

- `CITY MAP` — the tile grid that defines where roads and buildings are
- `WORLD` — the larger scrollable world built by tiling the map
- `PLAYER` — car physics, speed, turning, and boost
- `TRAFFIC` — spawning and moving NPC cars
- `COINS` — collectible placement and pickup detection
- `INPUT` — keyboard listener
- `HELPERS` — shared utility functions
- `UPDATE` — the logic that runs every frame
- `DRAW` — the rendering that runs every frame
- `GAME LOOP` — ties update and draw together via `requestAnimationFrame`
- `START / RESET` — initializes or resets state when a game begins

---

## Student Extension Ideas

These are good starting points for modifying the game:

- Change the player car color (`player.color` in `game.js`)
- Adjust the speed or boost power (`player.maxSpeed`, `player.accel`, `boostMult`)
- Add more coins or change how many points each one gives
- Edit the `MAP` array to redesign the city layout
- Add a timer that counts down instead of a score that counts up
- Make the wanted level decrease over time
- Add a second type of collectible with a different effect
- Display a game-over screen when wanted stars hit 5

---

## Tech Stack

- HTML5 Canvas for all in-game rendering
- Vanilla CSS for the HUD and overlay screens
- Vanilla JavaScript, no frameworks or libraries
- Google Fonts (Rajdhani) loaded via CDN

No installation, no build step, no dependencies to manage.

---

## License

MIT. Use it, remix it, break it, learn from it.