# darlynvailatti.github.io

Personal portfolio of Darlyn Vailatti, live at <https://darlynvailatti.github.io>.

Built with React, TypeScript and Vite. Each experience has a small [three.js](https://threejs.org) scene that plays as you scroll or hover over it.

## Run locally

Requires Node.js 22.12+ (or 20.19+). With [nvm](https://github.com/nvm-sh/nvm), `nvm use` picks the right version from `.nvmrc`.

```bash
npm install
npm run dev
```

Then open <http://localhost:5173>.

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build to `build/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check only |

## Where things live

- `src/data/content.ts` — all copy: profile, metrics, jobs, projects, journey, education. Edit this to update the site.
- `src/scenes/scenes.ts` — the three.js scenes (hero network + one per job). A job picks its scene with `scene: 'recipes' | 'broker' | 'services' | 'routes' | 'factory'`.
- `src/components/` — page sections and the ⌘K command palette.
- `src/styles/global.css` — design tokens and styles.
- `src/theme.ts` — the accent colour.

## Deploy

Pushing to `main` runs `.github/workflows/main.yml`, which builds the site and publishes `build/` to GitHub Pages.
