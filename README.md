# 🚪 Five Doors — Browser Escape Room

> A complete, self-contained mystery escape room built with **vanilla HTML, CSS, and JavaScript** — no frameworks, no build tools, no dependencies.

[![Live Demo](https://img.shields.io/badge/Play-Live%20Demo-c8a84b?style=for-the-badge)](#)
[![HTML](https://img.shields.io/badge/HTML5-pure-E34F26?style=flat-square&logo=html5&logoColor=white)](index.html)
[![CSS](https://img.shields.io/badge/CSS3-pure-1572B6?style=flat-square&logo=css3&logoColor=white)](style.css)
[![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](script.js)

---

## 🎮 About

**Five Doors** is a browser-based point-and-click escape room set inside a locked research facility. Players navigate five uniquely themed rooms, collect and combine items, decode clues, and solve puzzles — all against a 30-minute countdown.

The project was built in **12 iterative development phases**, demonstrating progressive enhancement from a bare HTML skeleton to a feature-complete game with audio, visual effects, achievements, multiple endings, and a full save system.

---

## ✨ Features

### 🏠 Five Themed Rooms
| Room | Theme | Puzzle Type |
|------|-------|-------------|
| Entry Room | Gloomy corridor | 4-digit keypad code |
| Study Room | Victorian library | Hidden key + locked desk |
| Laboratory | Cold science lab | Chemical symbol sequence |
| Secret Chamber | Hidden passage | Riddle answer |
| Exit Room | Emergency exit | Multi-item final escape |

### 🎒 Inventory & Item System
- **8-slot inventory** with category-coded item badges (key / tool / note / special)
- **Item inspection** modal with usage hints
- **Use-mode**: arm an item then click any room object to interact
- **Combination system**: combine compatible items to create new tools
  - `Flashlight (Dead)` + `D-Cell Battery` → `Working Flashlight`
  - Three `Note Fragments` → `Complete Note`
- **Hidden items** with score bonuses for finding all four

### 🧩 Puzzle Engine
Five distinct puzzle types, each with prerequisite checking and reward items:
- **Number Lock** — multi-digit code entry with real-time display
- **Hidden Key** — use-item-on-object unlock
- **Riddle** — free-text answer input
- **Symbol Match** — sequential symbol selection
- **Final Escape** — multi-condition gate (items + solved puzzles)

### 💡 Progressive Hint System
- Three tiers per puzzle: Small Hint → Medium Hint → Full Solution
- Each tier costs score points (−25 / −50 / −100)
- Tabbed modal lets players switch between any puzzle's hints
- Timer pauses automatically while hints are open

### ⏱ Countdown Timer
- 30-minute countdown with SVG ring indicator
- Visual urgency at 10 min (amber) and 5 min (red)
- Pulsing screen vignette and flashing digits when critical
- Pause / resume support; timer state persists across saves

### 🔊 Audio Engine (Web Audio API)
Synthesised sounds — no external audio files:
- Item pickup chime, door unlock click, puzzle fanfare
- Wrong-answer buzz, escape arpeggio, combination chime
- Timer warning alarm, timeout doom, hint ding, clue reveal

### ✨ Visual Effects
- Ambient room atmosphere: scanlines, animated mist, randomised light flicker
- Per-room themed glow (warm amber / cold blue / mystic purple / danger red)
- CSS particle bursts on puzzle solve
- Screen flash (green for success, red for wrong answers)
- Room shake on wrong input
- Door opening animation
- Inventory slot pop on item pickup

### 🏆 Achievements
| Achievement | Condition |
|-------------|-----------|
| 🚪 Escape Artist | Complete the game without timing out |
| 🧩 Puzzle Master | Solve all puzzles with zero hints |
| ⚡ Speed Runner | Escape with 20+ minutes remaining |
| 🔍 Detective | Discover all 15 clues |
| 🎒 Collector | Find all 4 hidden items |
| ⭐ Perfectionist | Achieve a Perfect Escape |
| 🔮 Truth Seeker | Unlock the Secret Ending |

### 🎭 Five Distinct Endings
Each ending has unique narrative text, themed colours, visual effects, and badge:

| Ending | Condition |
|--------|-----------|
| ⭐ Perfect Escape | All puzzles + all clues + artifact + no hints + time remaining |
| 🔮 Secret Ending | All 4 hidden items found + artifact placed |
| 🔍 Detective | All 15 clues discovered |
| 🚪 Normal Escape | Escaped — conditions above not met |
| 💀 Timeout | Timer reaches zero |

### 💾 Save System
- **Manual save** via HUD button or pause menu (with last-saved timestamp)
- **Auto-save** on every room change, puzzle solve, and 60-second interval
- **Load screen** shows save metadata: room, time remaining, puzzle/clue counts
- **New Game confirmation** prevents accidental save overwrite
- **Delete Save** with confirmation dialog
- Achievements and high scores stored separately from game saves (persist across resets)
- Top 5 high scores with gold / silver / bronze medals

### 📊 Score System
| Component | Value |
|-----------|-------|
| Base score | 1,000 pts |
| Time remaining | +0.5 pts / second |
| Clues found | +15 pts each |
| Puzzles solved | +50 pts each |
| Artifact placed | +150 pts |
| Hidden items | +30 pts each |
| Hint penalty | −25 / −50 / −100 pts per hint |

---

## 🛠 Technical Highlights

- **Zero dependencies** — pure HTML / CSS / JavaScript, opens directly in any browser
- **Data-driven architecture** — rooms, items, clues, puzzles, combinations, and hints are all plain data objects; the engine is separate from the content
- **Web Audio API synthesis** — all 10 sound effects generated programmatically, no audio files
- **CSS custom properties** throughout — theming, per-ending colours, and per-room atmosphere all driven by `[data-*]` attributes and CSS variables
- **Accessibility** — ARIA roles on all dialogs, focus management with focus trap, Escape key closes modals, `aria-live` announcements for screen readers, `prefers-reduced-motion` support
- **Mobile-ready** — responsive at 380px–1440px, safe-area insets for notched phones, 44px minimum touch targets, iOS zoom prevention
- **Performance** — `will-change` hints on animated layers, `requestAnimationFrame` for DOM updates, `steps()` timing functions on heavy flicker animations

---

## 📂 Project Structure

```
five-doors/
├── index.html      # Single HTML file — all game screens and modals
├── style.css       # ~2,300 lines — 49 named sections, CSS variables throughout
├── script.js       # ~3,600 lines — 25 sections, fully data-driven
└── README.md       # This file
```

**No build step required.** Open `index.html` in any modern browser.

---

## 🚀 Running the Project

### Option 1 — Open directly
```bash
# Clone the repository
git clone https://github.com/<your-username>/five-doors.git
cd five-doors

# Open in your default browser (macOS)
open index.html

# Open in your default browser (Linux)
xdg-open index.html

# Open in your default browser (Windows)
start index.html
```

### Option 2 — Local development server
```bash
# Python (built-in)
python3 -m http.server 8080

# Node.js (npx)
npx serve .

# Then open http://localhost:8080
```

### Option 3 — VS Code Live Server
Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension, right-click `index.html`, and select **Open with Live Server**.

---

## 🎯 How to Play

1. **Navigate** rooms using the arrow buttons or the room navigation bar
2. **Click** objects to examine, collect, or interact with them
3. **Inventory** — click items to inspect, use, or combine them
   - Click once to select → click an object to use it on that object
   - Click two combinable items to attempt a combination
4. **Puzzles** — click puzzle objects to open their interaction panel
5. **Clue Journal** — collects evidence automatically; review it for codes and hints
6. **Escape** — reach the Exit Room with the required items and complete the final puzzle

### Controls
| Action | How |
|--------|-----|
| Move between views | ← → arrow buttons |
| Change rooms | Room navigation bar (bottom) |
| Open menu | ☰ HUD button or `Escape` while in-game |
| Close any dialog | ✕ button, `Escape` key, or click outside |
| Toggle sound | 🔊 HUD button |
| Open hints | 💡 HUD button (score penalty applies) |
| Save game | 💾 HUD button |

---

## 📋 Development Phases

| Phase | Feature |
|-------|---------|
| 1–4 | Core game loop, rooms, objects, clue journal, navigation |
| 5 | Advanced inventory, item use, item combining |
| 6 | Countdown timer, pause/resume, urgency effects |
| 7 | Progressive hint system, score calculation |
| 8 | Web Audio API sounds, particle VFX, room atmosphere |
| 9 | Achievement system, high scores, hidden item scoring |
| 10 | Five distinct endings with narrative and themed visuals |
| 11 | Full save/load system with metadata, confirmations, delete |
| 12 | Accessibility, mobile polish, loading screen, title shimmer |

---

## 🌐 Browser Support

| Browser | Support |
|---------|---------|
| Chrome / Edge 90+ | ✅ Full |
| Firefox 90+ | ✅ Full |
| Safari 15+ | ✅ Full |
| Mobile Chrome / Safari | ✅ Responsive |
| IE 11 | ❌ Not supported |

Requires: `CSS Custom Properties`, `Web Audio API`, `localStorage`, `CSS Grid`, `ES2020`.

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

## 👤 Author

**BrundaSatish** — built as a portfolio project demonstrating full game development using only web platform APIs.

> *"Five rooms. Five puzzles. One way out."*
