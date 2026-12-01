# Neon Arcade

A neon arcade website with interactive effects, mini games and toys. It's plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Features

- **Interactive starfield**: stars are pulled toward your cursor and burst with particles when you click
- **Five games** (best scores are saved in the browser)
  - 🐍 Neon Snake: speeds up as you grow; keyboard or swipe
  - 🧱 Brick Blaster: breakout with levels and lives
  - 🃏 Memory Flip: match eight pairs in as few moves as you can
  - ⚡ Quick Draw: reaction-time test over five rounds
  - 🤖 Tic-Tac-Bot: a minimax bot that never loses
- **Toys**
  - Synth Pad: 16 pentatonic pads played with WebAudio (keys 1–8, Q–I)
  - Gravity Box: drop, fling and stack glowing balls, or flip gravity
- 3D tilt on cards, glitch title, typing effect, sound effects
- A hidden Konami code easter egg

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Deploy

Because it's a static site, it works on GitHub Pages. In the repo, go to **Settings → Pages**, pick the `main` branch and the `/ (root)` folder, then save.
