# Mochi Cove

A cozy 3D pastel island adventure hosted on Cloudflare Workers (`island.mh83.in`). Explore five interconnected biomes, gather shells and berries, bake island treats, furnish visitor cabins, snap scenic postcards, and chat with animal neighbors.

## Highlights

- **100% Playable Offline Out-of-the-Box**: Sculpted vertex-colored Three.js / React Three Fiber island (`Mochi Plaza`, `Sunbeam Beach`, `Crystal Lagoon`, `Whispering Woods`, `Starlight Peak`), leaf-gliding traversal, Web Audio ambient synthesizer, 10 crafting/baking recipes, progression quests, and persisted browser saves.
- **Optional BYOK Gemini AI (`$10`/mo Google AI Pro Credits)**: Paste your Google AI Studio Gemini API key in **AI & Assets** (kept in browser `localStorage`, proxied statelessly via `/api/gemini`) to unlock unscripted villager conversations with memory and village gossip, dynamic quests, Experimental Pot dish invention, and **Gemini Image** illustrated postcards.
- **Companion Google Colab 3D Asset Forge**: Use [`colab/mochi_cove_asset_forge.ipynb`](colab/mochi_cove_asset_forge.ipynb) on Colab L4/A100 GPUs (200 monthly compute units) + Google Drive to synthesize custom `.glb` buildings, trees, and characters with Flux + TRELLIS and hot-swap them into the live 3D world.

## Local Development

```bash
npm install
npm run dev
```

## Build & Deploy to Cloudflare Workers

```bash
npm run build
npx cf deploy
```

Preview safely without uploading:

```bash
npx cf deploy --dry-run
```
