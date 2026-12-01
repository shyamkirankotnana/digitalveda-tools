# Digital Veda free tools

Built files for the free tools at https://digitalveda.in/tools/, one folder per tool under `tools/`.

Each tool's source code lives in its own public repo and is built into `tools/<slug>/` by the **Build tool** workflow (Actions tab, inputs `slug` and `repo`). Share images are rendered by `tools/_og/render.mjs` from `tools/_og/<slug>.js`.

| Tool | Folder | Source |
| --- | --- | --- |
| Google review link + QR poster maker | `tools/google-review-qr/` | dv-google-review-qr |
| Ads budget planner (INR) | `tools/ads-budget-planner/` | dv-ads-budget-planner |
| AI video shot prompt builder | `tools/shot-prompt-builder/` | dv-shot-prompt-builder |
| Reels & Shorts safe zone checker | `tools/reels-safe-zone/` | dv-reels-safe-zone |

Everything runs in the browser: no backend, no sign-up, nothing uploaded.

License: MIT.
