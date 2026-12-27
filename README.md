# threejs-x-space

Playful Three.js experiments, strange machines, visual systems, and interactive ideas built for the browser.

`threejs-x-space` is a public collection for exploring what real-time 3D can feel like on the web. Each experience starts with a focused visual or interaction idea, develops its own art direction, and remains part of a shared portal that makes the collection easy to explore.

The project uses Three.js, React Three Fiber, React, TypeScript, and Vite in a pnpm and Turborepo workspace.

[Explore the live collection](https://cofy-x.github.io/threejs-x-space/)

## Current experiences

| Experience | Main interaction | Details |
| :--- | :--- | :--- |
| [13 — Dali — The Lake Wind](https://cofy-x.github.io/threejs-x-space/experiences/dali) | Walk through a Bai village and coast down to Erhai on a bicycle. | [Experience notes](packages/experience-dali/README.md) · [Original prompt](packages/experience-dali/docs/original-prompt.txt) |
| [12 — Beiping — First Snow](https://cofy-x.github.io/threejs-x-space/experiences/beijing) | Walk home in the first snow of 1992, enter a Beijing courtyard and wipe a misty window. | [Experience notes](packages/experience-beijing/README.md) · [Original prompt](packages/experience-beijing/docs/original-prompt.txt) |
| [11 — Hong Kong — The Last Fare](https://cofy-x.github.io/threejs-x-space/experiences/hong-kong) | Walk a neon street in the rain in 1998, then ride a red cab to Victoria Harbour. | [Experience notes](packages/experience-hong-kong/README.md) · [Original prompt in English](packages/experience-hong-kong/docs/original-prompt.md) |
| [10 — Shanghai — The Long Summer](https://cofy-x.github.io/threejs-x-space/experiences/shanghai) | Walk a shikumen lane in 1996. See a bicycle shadow on cotton as a father comes home. | [Experience notes](packages/experience-shanghai/README.md) · [Original prompt in English](packages/experience-shanghai/docs/original-prompt.md) |
| [09 — Suzhou — Rain at Six](https://cofy-x.github.io/threejs-x-space/experiences/suzhou) | Step out of a lane into the morning rain and follow a sculling boat under a stone bridge. | [Experience notes](packages/experience-suzhou/README.md) · [Original prompt in English](packages/experience-suzhou/docs/original-prompt.md) |
| [08 — Chongqing — River Steps](https://cofy-x.github.io/threejs-x-space/experiences/chongqing) | Descend through old Yuzhong after a storm and watch a narrow alley open onto the Yangtze at dusk. | [Experience notes](packages/experience-chongqing/README.md) · [Original prompt in English](packages/experience-chongqing/docs/original-prompt.md) |
| [07 — After Rain](https://cofy-x.github.io/threejs-x-space/experiences/after-rain) | Walk through a Japanese neighborhood at dusk and see lanterns, clouds and wires reflected in the rain-soaked street. | [Experience notes](packages/experience-after-rain/README.md) · [Original prompt in English](packages/experience-after-rain/docs/original-prompt.md) |
| [06 — Octo's Cube](https://cofy-x.github.io/threejs-x-space/experiences/cube) | Join a curious young octopus on a sunlit reef. Orbit the scene, follow its gaze and step through a puzzle one turn at a time. | [Experience notes](packages/experience-cube/README.md) · [Original prompt in English](packages/experience-cube/docs/original-prompt.md) |
| [05 — Clockwork Courier](https://cofy-x.github.io/threejs-x-space/experiences/courier) | Guide a little postal robot across mechanical islands, reuse one energy core, and bring a lighthouse back to life. | [Experience notes](packages/experience-courier/README.md) |
| [04 — Aster — Hangar 04](https://cofy-x.github.io/threejs-x-space/experiences/robot) | Transform four vehicles in a coastal hangar, track individual parts and inspect the mechanism frame by frame. | [Experience notes](packages/experience-robot/README.md) · [Remaster brief in English](packages/experience-robot/docs/remaster-prompt.md) |
| [03 — Living Ink](https://cofy-x.github.io/threejs-x-space/experiences/living-ink) | Tap and drag to paint flowing pigment, tune the current, and save the artwork as a PNG. | [Experience notes](packages/experience-living-ink/README.md) |
| [02 — ORBITAL — The Grand Tour](https://cofy-x.github.io/threejs-x-space/experiences/orbital) | Guide ASTRA-02 on three flybys, photograph the encounters and replay your flight. | [Experience notes](packages/experience-orbital/README.md) · [Remaster brief in English](packages/experience-orbital/docs/remaster-prompt.md) |
| [01 — OPUS — Mechanical Symphony](https://cofy-x.github.io/threejs-x-space/experiences/mechanical-symphony) | Drive six machines with a handwheel, photograph their inner mechanisms and conduct a mechanical ensemble. | [Exhibition notes](packages/experience-mechanical-symphony/README.md) · [Original prompt in English](packages/experience-mechanical-symphony/docs/original-prompt.md) |

Each experience owns its art direction and primary interaction. The portal provides a consistent collection identity, while responsive behavior, accessibility, and frame stability remain shared expectations. See the [experience design guidance](.x/design.md) for the design and review criteria.

## Getting started

Requirements:

- Node.js 20 or newer
- pnpm 11.5.1

Install dependencies and start the portal:

```sh
pnpm install
pnpm dev
```

The local portal is available at `http://localhost:5173/` by default. Open an experience from the portal, or use `/experiences/<id>` with `dali`, `beijing`, `hong-kong`, `shanghai`, `suzhou`, `chongqing`, `after-rain`, `cube`, `courier`, `robot`, `living-ink`, `orbital`, or `mechanical-symphony` as the ID. The original `/experiences/turbofan` and `/experiences/turbofan.html` links open the first OPUS study. The `/threejs-x-space/` prefix applies to production builds, not the development server.

## Validation

Run the repository checks before final review:

```sh
pnpm build
pnpm lint
pnpm typecheck
```

## Repository structure

```text
apps/
  portal/                 Collection, navigation, and route loading
packages/
  experience-*/           Self-contained Three.js experiences
  three-utils/            Reusable Three.js and math utilities
  ui/                     Themeable shared interface primitives
  config-*/               Shared TypeScript and ESLint configuration
.x/                       Maintainer guidance and design principles
```

Experiences remain separate packages so their scene logic, interface, dependencies, and visual direction can evolve independently. The portal owns discovery and navigation, while shared packages stay themeable and free from assumptions tied to a single experience.

## Adding an experience

1. Create `packages/experience-<name>` with a package manifest, an exported experience component, and the configuration and check scripts used by existing experience packages.
2. Keep its scene, state, interface, and styles inside that package until a pattern is proven reusable.
3. Add the package to `apps/portal/package.json` dependencies using `workspace:*`, run `pnpm install` to update the lockfile, and register its metadata and lazy loader in `apps/portal/src/experiences.ts`.
4. Provide a lightweight portal preview that does not eagerly load the full Three.js scene.
5. Support the `/threejs-x-space/` GitHub Pages base path.
6. Update the catalog above and add a short package README describing the experience.
7. Follow the [design review checklist](.x/design.md#review-checklist) and [validation requirements](AGENTS.md#validation).

Read [AGENTS.md](AGENTS.md) and the [.x maintainer index](.x/README.md) before making repository changes.

## GitHub Pages

The portal is published at:

[`https://cofy-x.github.io/threejs-x-space/`](https://cofy-x.github.io/threejs-x-space/)

The [GitHub Pages workflow](.github/workflows/deploy-pages.yml) builds and deploys every push to `main`. It can also be started manually from GitHub Actions.

The [Portal build](apps/portal/vite.config.ts) emits a small HTML entry for each live path in the [experience registry](apps/portal/src/experiences.ts). Pages serves these files at the extensionless URLs in the catalog, so opening or refreshing an experience returns HTTP 200. The workflow keeps `404.html` as a fallback for unknown paths.

To test the Pages paths locally after `pnpm build`, run `pnpm --filter @threejs-x-space/portal preview` and open [the production preview](http://localhost:4173/threejs-x-space/). The preview serves the built assets under the same prefix as GitHub Pages.

## Project status

This is an evolving experiment collection. Experience concepts, shared primitives, and internal APIs may change as new work reveals better abstractions.

## License

Original source code in this repository is available under the [MIT License](LICENSE).

Third-party dependencies, models, textures, fonts, audio, and other assets remain subject to their own licenses and usage terms. Record required attribution and notices alongside the owning experience or in a repository-level notice file. See the [ORBITAL — The Grand Tour asset credits](packages/experience-orbital/ASSET_CREDITS.md) for the imagery currently used in that experience.
