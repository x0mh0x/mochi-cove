# Mochi Cove — Google Colab 3D Asset Forge

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/x0mh0x/mochi-cove/blob/main/colab/mochi_cove_asset_forge.ipynb)

Turn your **Google AI Pro 200 monthly Colab Compute Units** and **5 TB Google Drive** into a custom 3D prop & villager studio for Mochi Cove using **Hunyuan3D-2** + **SDXL-Turbo** (or optional Gemini Image).

## Quick Start

1. Click **[Open in Colab](https://colab.research.google.com/github/x0mh0x/mochi-cove/blob/main/colab/mochi_cove_asset_forge.ipynb)**.
2. Set your GPU: **Runtime → Change runtime type → L4 GPU** (or **A100 GPU**).
3. Click **Runtime → Run all** and approve the Google Drive mount prompt.
4. When finished (~4–6 minutes for the 3 starter assets), `mochi_cove_assets.zip` downloads automatically (and is saved to `/MyDrive/MochiCoveAssets/public_assets/`).
5. **Instant Live Preview:** Unzip `mochi_cove_assets.zip`, open [island.mh83.in](https://island.mh83.in) → **Settings (gear icon) → Colab 3D Assets**, and click **Load .glb** on matching slots (`bakery`, `biscuit`, `sakura_tree`, etc.).
6. **Clean Up Colab:** Click **Runtime → Disconnect and delete runtime** when done so no idle GPU units are consumed.
7. **Permanent Hosting on `island.mh83.in`:** Copy the `.glb` files and updated `manifest.json` into `public/assets/`, commit, and run `npx cf deploy`.
