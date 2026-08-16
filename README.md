# Beckon Moonlight Rhythm Raid

M8S Beckon Moonlight mechanic simulator with parallel rhythm gameplay.

## Run

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000

## Controls

| Input | Action |
|-------|--------|
| W/S | Forward / backward |
| A/D | Rotate (or strafe with RMB) |
| Q/E | Strafe |
| Mouse drag | Camera / player rotation |
| SPACE (default) | Rhythm hit |

Rhythm key is configurable at start (SPACE, 1, or left mouse).

## Mechanic

- 4 boss clones spawn at cardinals with random order and sword side
- Pink spread marks on DPS or tanks/healers; stack mark on one other player
- After resolution: heal, then sequential half-room cleaves
- Second mark patch during 2nd cleave; resolves after 4th cleave
- 10,000 HP; dead zone at arena edge is instant death

## Todos

- Feature: cross bar
- Feature: hotbar click VFX
- Fix: gamepad strafe camera should not move (like keyboard legacy mode with camera fixing disabled)

- Refactor: controller base
- Refactor: key bind / hotbar
- Refactor: action set
- Refactor: boss class
- Refactor: separate logic/canvas update
- Refactor: sync event with update()
- Refactor: fault analyzer
- Refactor: extract types

- Enhance: waymark
- Enhance: character and boss
