# Mochi Cove — Google Colab 3D Asset Forge

Turn your **Google AI Pro 200 monthly Colab Compute Units** and **5 TB Google Drive** into a custom 3D prop & villager studio for Mochi Cove.

## Quick Start

1. Open `mochi_cove_asset_forge.ipynb` in Google Colab (`Runtime -> Change runtime type -> L4` or `A100`).
2. Run Cells 1–4. Generated `.glb` files and `manifest.json` save directly to `/MyDrive/MochiCoveAssets/public_assets/`.
3. **Instant Live Preview**: Open **AI & Assets -> Colab 3D Assets** inside Mochi Cove and drag-and-drop any `.glb` file onto its matching slot (`bakery`, `biscuit`, `lighthouse`, `sakura_tree`, etc.).
4. **Permanent Hosting on `island.mh83.in`**: Copy the `.glb` files and updated `manifest.json` into `public/assets/` and redeploy (`npm run deploy`).
