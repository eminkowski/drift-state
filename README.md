# Drift State

A neon arcade drifting game built with React, TypeScript, and PixiJS. The track degrades as you play, forcing cleaner lines and riskier drift chains over time.

## Stack

- **React 19** — menus, HUD, run summary
- **PixiJS v8** — game loop, rendering, particles
- **Zustand** — app state and local high score
- **Web Audio API** — procedural sound effects (no asset files)
- **Vite** — dev and build

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Controls

| Input | Action |
|-------|--------|
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake |
| `A` / `←` `D` / `→` | Steer |
| `Space` | Handbrake drift (tighter slide) |
| `Esc` | Pause / resume |

Turn hard at speed to drift and build combo. Space makes slides tighter. Skim the track edge for near-miss bonuses.

## Gameplay

- **75-second runs** with a 3-second countdown
- **Track decay** — sections wear out after repeated use, then become unstable
- **Combo tiers** — NICE → SICK → INSANE as your multiplier climbs
- **Near misses** — graze the edge without hitting the wall for bonus points
- **Boost pickups** — three per lap for speed bursts and bonus score
- **Local high score** persisted in the browser

## Project layout

```text
src/
  app/           React shell
  game/          Pixi game loop and systems
  ui/            Screens and HUD
  state/         Zustand store
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
