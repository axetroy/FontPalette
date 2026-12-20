# FontPalette

A purely frontend, zero-backend online font viewer and multi-font comparison tool. Upload local fonts to instantly view font properties, preview rendering in 8 languages, and compare up to 4 fonts at once. Font files are parsed entirely in the browser and never uploaded to any server.

Detailed design: [docs/DESIGN.md](docs/DESIGN.md).

[中文](./README.md) | English

## Features

- **Font upload and management**: click or drag-and-drop to upload TTF / OTF / WOFF, up to 4; remove or clear; WOFF2 shows a conversion hint; records recently used font metadata (no files)
- **Built-in fonts**: 9 common open-source fonts (Roboto, Open Sans, Lato, Montserrat, Merriweather, Playfair Display, Lobster, Roboto Mono, ZCOOL KuaiLe) — click to add, no upload needed
- **Font properties panel**: family name, weight, style, version, glyph count, unitsPerEm, ascender / descender, language coverage (8 languages judged as supported / partial / not supported by base character samples)
- **Render preview**: Canvas 2D path drawing; 8 language presets + custom text (up to 200 chars); font size 12–120px; light / dark / custom backgrounds; text color auto-adapts by contrast
- **Multi-font comparison**: side-by-side mode (4 columns desktop / 2 tablet / 1 mobile), row mode, overlap mode; all fonts share one set of preview params and redraw in sync
- **Render mode switching**: every font (uploaded or built-in) can switch between "Canvas render" (Canvas 2D + browser font engine `fillText`) and "CSS render" (DOM + browser font engine); screenshot export follows the current mode
- **Render consistency**: both renderers share the same browser-metric line breaking, line height and baseline, FontFace metric override, and explicit weight/style, so switching modes keeps the image identical
- **Screenshot export**: compose the current comparison into a PNG download
- **Multilingual UI**: interface supports Chinese and English, switchable manually, defaults to system language
- **Performance**: Web Worker parses fonts and generates paths; main thread LRU PathCache (cap 50); Canvas draws at device pixel ratio

## Tech stack

React 18 · TypeScript · Vite · Zustand · opentype.js · Canvas 2D · Web Worker · CSS Modules · Vitest

## Local development

Package manager: [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev        # start dev server
pnpm test       # run unit tests
pnpm build      # type check and build to dist/
pnpm preview    # preview build output
```

## Auto deploy to GitHub Pages

The repo includes `.github/workflows/deploy.yml`: on push to `main` or manual trigger, it installs deps, runs tests, builds, and publishes to GitHub Pages.

First time: in the repo's **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**. After that, every push to `main` updates the site at `https://<user>.github.io/FontPalette/`.

`vite.config.ts` sets `base: './'`, so build output uses relative paths and deploys fine under a project subpath.

## Directory structure

```
├── .github/workflows/deploy.yml   # GitHub Pages auto deploy
├── docs/DESIGN.md                 # design guide
├── public/
│   ├── favicon.svg
│   └── builtin-fonts/             # built-in open-source fonts (OFL 1.1)
├── src/
│   ├── components/                # UploadZone / BuiltinFonts / FontCard / PropertyPanel / PreviewCanvas / CompareBar / Toolbar / EmptyState / Toast
│   ├── workers/fontParser.worker.ts   # Web Worker: parse font meta, layout, generate paths
│   ├── engine/
│   │   ├── renderer.ts            # Canvas 2D drawing (side / row / overlap)
│   │   ├── pathCache.ts           # LRU PathCache
│   │   ├── fontWorkerClient.ts    # Worker messaging
│   │   ├── color.ts               # background, text contrast, overlap colors
│   │   └── exportScreenshot.ts    # screenshot export
│   ├── store/useFontStore.ts      # Zustand global state
│   ├── data/presets.ts            # language presets
│   ├── data/builtinFonts.ts       # built-in font list
│   ├── data/coverage.ts           # character coverage stats
│   ├── styles/tokens.css          # design tokens
│   ├── types/font.ts
│   └── App.tsx
└── tests/core.test.ts             # Vitest unit tests
```

## License

This project is open source under the [MIT License](./LICENSE).