# deploy/

How digitalveda.in is published (GitHub Pages, workflow `.github/workflows/deploy.yml`):

1. Builds the site from [digitalveda-site](https://github.com/shyamkirankotnana/digitalveda-site) into the site root.
2. Copies this repo's `tools/` folder to `/tools/` (minus `tools/_og` and READMEs).
3. Runs `deploy/assemble.mjs`, which
   - copies `deploy/404.html`,
   - writes a redirect page for every old WordPress address in `deploy/redirects.json`,
   - writes `sitemap.xml`, `robots.txt` and `.nojekyll`.

The casino spam posts that the 2026 WordPress hack added are not redirected on purpose: they return 404
so search engines drop them.

The deploy runs on every push to this repo, after each "Build tool" or "Render share image" run,
once a day at 01:41 UTC (to pick up site changes), and by hand from the Actions tab.
