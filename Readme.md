# Enhanced Bouncing Balls Simulation

> A beginner-friendly, fully commented OOP JavaScript project built on the MDN "Bouncing Balls" demo.  
> No frameworks, no libraries — pure HTML5, CSS3 and Vanilla JavaScript.

---

## Features

- ✅ OOP using Classes & Inheritance (`Shape → Ball`, `Shape → EvilCircle`)
- ✅ Ball ↔ Ball Collision Detection with random colour change
- ✅ Evil Circle controlled by **WASD** (eats balls on contact)
- ✅ Keyboard Controls (Space, R, G)
- ✅ Gravity mode (toggle ON/OFF)
- ✅ Particle explosion effect when a ball is eaten
- ✅ Synthesised sound effects (Web Audio API, no external files)
- ✅ Live FPS counter & elapsed timer
- ✅ Pause / Resume / Restart controls
- ✅ Ball Count slider (10–100)
- ✅ Speed slider (real-time rescaling)
- ✅ Responsive canvas (auto-resizes with browser window)
- ✅ Dark Mode / Light Mode toggle
- ✅ Glassmorphism UI (pure CSS)
- ✅ Smooth page fade-in animation
- ✅ Info panel with controls, features & live settings

---

## Technologies

- HTML5 (Canvas API)
- CSS3 (Custom Properties, Glassmorphism, Animations)
- JavaScript ES6+ (Classes, Arrow Functions, Template Literals, Destructuring)
- HTML5 Canvas 2D Context
- Web Audio API

---

## JavaScript Concepts Practised

| Concept | Where |
|---|---|
| Classes | `Shape`, `Ball`, `EvilCircle`, `Particle` |
| Inheritance | `Ball extends Shape`, `EvilCircle extends Shape` |
| Constructors | All classes |
| Methods | `draw()`, `update()`, `collisionDetect()` |
| Objects & Arrays | `balls[]`, `particles[]`, `keys{}` |
| Loops | `for...of` in every animation frame |
| Event Listeners | Keyboard, resize, buttons, sliders |
| Canvas API | `ctx.arc()`, `ctx.fill()`, etc. |
| `requestAnimationFrame` | Main animation loop |
| DOM Manipulation | HUD stats, toggle classes, slider values |
| Web Audio API | Synthesised sound effects |
| Closures | `settings` getter object |

---

## Project Structure

```
bouncing-balls/
│
├── index.html   ← Canvas, HUD, control panel, info overlay
├── style.css    ← Glassmorphism UI, dark/light themes, responsive layout
├── script.js    ← All classes (Shape, Ball, EvilCircle, Particle) + game loop
└── README.md    ← This file
```

---

## Installation

1. Download or clone this folder.
2. Open **`index.html`** in any modern browser (Chrome, Firefox, Edge, Safari).
3. Press **▶ Start** and use **WASD** to control the Evil Circle!

> No build tools, no npm, no internet connection required.

---

## Controls

| Control | Action |
|---|---|
| **▶ Start / Pause / Resume** | Button or **Space** |
| **↺ Restart** | Button or **R** |
| **W / A / S / D** | Move Evil Circle |
| **G** | Toggle Gravity |
| **Speed slider** | Change ball speed instantly |
| **Ball Count slider** | Takes effect on next Restart |
| **Gravity toggle** | Enable/disable downward gravity |
| **Dark Mode toggle** | Switch between dark and light themes |
| **Sound toggle** | Mute/unmute all sound effects |

---

## Class Hierarchy

```
Shape (base)
├── Ball
│   ├── draw()           → renders filled circle with glow
│   ├── update()         → moves, bounces off walls, applies gravity
│   └── collisionDetect()→ changes colour on ball-to-ball overlap
│
└── EvilCircle
    ├── draw()           → renders hollow circle with glow
    ├── update()         → reads WASD keys, clamps to canvas
    └── collisionDetect()→ eats (removes) balls it overlaps
```

---

## Future Improvements

- Multiple Evil Circles
- Mouse / touch controls for Evil Circle
- Power-ups (freeze, shield, magnet)
- Multiplayer (two Evil Circles on one keyboard)
- Physics improvements (elastic collisions, mass)
- High-score board (localStorage)
- Mobile swipe controls