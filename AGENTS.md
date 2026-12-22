# AGENTS.md — RifleJS Repository Guide

## Project Identity
- **Library Name:** `riflejs`
- **GitHub Organization:** `riflejss` (`https://github.com/riflejss/riflejss.github.io`)
- **Theme:** Meadow aesthetic (`#2f5d3a` moss green, `#f4f7f1` sage background, `#e9b949` sunlit gold accents).

## Build & Verification Commands
- `npm run build:lib` — Compiles TypeScript declarations/JS into `dist/` and copies `src/RiflePeer.css` to `dist/RiflePeer.css`.
- `npm run build:pages` — Builds the Vite demo into `docs-dist/` for GitHub Pages.

## Coding Conventions
- Keep zero required backend dependencies; signaling uses MQTT over WSS (`wss://broker.emqx.io:8084/mqtt`).
- Always guard `connect()` behind `signalReady === true` and `sendMessage()` behind `status === 'connected'`.
- Preserve `exports` in `package.json` (`"."` and `"./styles.css"`) so downstream repos can install via `"riflejs": "github:riflejss/riflejss.github.io"`.
