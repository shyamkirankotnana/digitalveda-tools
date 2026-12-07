# Digital Veda free tools

Built files for the free tools at https://digitalveda.in/tools/, one folder per tool under `tools/`.
`tools/index.html` is the hub page that lists them all.

| Tool | Folder | Source |
| --- | --- | --- |
| Review Booster: Google review link + QR poster maker | `tools/google-review-qr/` | [dv-google-review-qr](https://github.com/shyamkirankotnana/dv-google-review-qr) |
| Google Reviews Widget: all Google reviews on any website | `tools/google-reviews-widget/` | static, in this folder |
| Ads budget planner (INR) | `tools/ads-budget-planner/` | [dv-ads-budget-planner](https://github.com/shyamkirankotnana/dv-ads-budget-planner) |
| Shot Builder: AI video and image prompt maker | `tools/shot-prompt-builder/` | static, in this folder |
| Safe Zone Check: Reels and Shorts | `tools/reels-safe-zone/` | static, in this folder |

## How the files get here

- Tools with their own source repo are Vite projects. The **Build tool** workflow
  (`.github/workflows/build-tool.yml`, Actions tab, inputs `slug` and `repo`) builds the repo
  into `tools/<slug>/` and renders `tools/<slug>/og.png` from `tools/_og/<slug>.js`.
- Static tools are edited in place. **Render share image** (`render-og.yml`) refreshes their `og.png`.

## Hosting

Copy the whole `tools/` folder to the web root of digitalveda.in so the hub is at `/tools/`
and each tool at `/tools/<slug>/`. Every tool uses relative paths and works from any static host.

Everything runs in the browser: no backend, no sign-up, nothing uploaded.

License: MIT.
