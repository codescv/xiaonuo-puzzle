# 小诺拼拼宝 (Xiaonuo Puzzle)

Offline-first storybook jigsaw, object-matching, and letter-train English learning game for young children (iPad landscape-first, responsive for phones).

## Features

- **Two Storybook Worlds**: Ice Kingdom & Sunny Backyard.
- **Three Play Modes**:
  1. **Scene Jigsaw + Interactive Word Theater** (4 / 6 / 9 / 12 interlocking pieces, magnetic snap, optional guide picture, tap-to-read hotspots upon completion).
  2. **Object Silhouette Puzzle** (drag die-cut illustrated vocabulary objects into scenic backdrops with instant spoken word + phrase).
  3. **Letter Word Train** (3–4 letter words with pastel wooden letter blocks, spoken letters, and animated train departure).
- **Sticker Word Album**: 20 collectible illustrated vocabulary stickers + Listen & Find mini-game.
- **Parent Gate & Eye-Care Timer**: Hold-to-unlock math gate, difficulty & hint toggles, optional 10–30 minute gentle bedtime timer.

## Development

```bash
./scripts/dev-env.sh pnpm install
./scripts/dev-env.sh pnpm typecheck
./scripts/dev-env.sh pnpm test
./scripts/dev-env.sh pnpm build
./scripts/dev-env.sh pnpm test:e2e
./scripts/dev-env.sh pnpm ios:prepare
bash scripts/build-android.sh
```
