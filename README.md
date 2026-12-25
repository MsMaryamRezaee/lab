# `lab.maryamrezaee.me`

Maryam Rezaee's academic technical blog — built with **Astro 5 + MDX**, a **100% global CSS design-token system** (Hybrid Flat-Neumorphism · Monochrome + Yellow + Violet · Light/Dark modes), self-hosted **Space Grotesk + IBM Plex** typography, build-time **KaTeX** & **Violet Night** code highlighting, **Pagefind** offline search, automated **OpenGraph PNG cards**, and a custom **Section-Aware Kinetic Trail Scrollbar**.

---

## Local Preview & Development

### 1. Fast Live-Reload Dev Server (best while writing posts or tweaking styles)
```bash
npm run dev
```
Then open **`http://127.0.0.1:4321`** in your browser.
*(Note: Offline `⌘K` Pagefind search requires a production build index; during `npm run dev`, the modal shows a friendly reminder.)*

### 2. Full Production Preview (including `⌘K` Pagefind Search, RSS, Sitemap & OG PNG Cards)
```bash
npm run build
npm run preview
```
Then open **`http://127.0.0.1:4321`** (or the port printed in your terminal) to preview the exact production bundle with full offline search working.

### 3. Type-Check & Design-System Audit
```bash
npm run check
npm run audit:tokens
```

---

## Writing & Backdating Posts

Create a new `.md` or `.mdx` file inside `src/content/posts/`:

```yaml
---
title: "Your Post Title"
description: "A concise 1–2 sentence hook for cards, RSS, and OG previews."
pubDate: 2023-06-15                  # Manually set to ANY past or present date!
updatedDate: 2026-12-24              # Optional: renders an Updated badge
originalNote: "Migrated from my 2023 notes"  # Optional provenance banner
track: "research"                    # research | guides | builds | workflows | snippets
tags: ["ai", "pytorch"]
series: "ebm-field-notes"            # Optional multi-part grouping slug
seriesTitle: "Energy-Based LLM Interpretability"
seriesOrder: 2
featured: false                      # Set true to pin to the Home Featured Bento
featuredOrder: 1                     # Optional ordering among featured posts
maturity: "field-tested"             # seedling | lab-note | field-tested
labId: "EXP-002"                     # Optional lab index code
bibKey: "rezaee2023_example"         # Optional custom BibTeX citation key
showBibtex: true                     # Optional override (default: true for research/guides)
draft: false                         # Set true to hide from production builds
---
```

### Reusable MDX Lab Toolkit (Auto-Available — No Imports Needed)
Both `.md` and `.mdx` posts support frontmatter, KaTeX math, dual-theme Shiki code blocks, Mermaid diagrams, and styled plain HTML elements (`<img>` with click-to-zoom lightbox, `<figure>`/`<figcaption>`, and `<details>`/`<summary>`).

Inside `.mdx` posts, all Lab components from [`src/components/mdx`](src/components/mdx/index.ts) are injected automatically by [`src/pages/posts/[slug].astro`](src/pages/posts/[slug].astro) — no `import` line required:
- `<Callout>`, `<Accordion>`, `<Sidenote>`, `<Figure>`, `<CompareSlider>`, `<ResourceCard>`, `<EnergyDemo>`
- **Math:** Inline `$E_\theta(x)$` and display `$$...$$` compiled at build time via KaTeX.
- **Code Blocks:** Supports `title="filename.py"`, line highlights `{3,5-7}`, `collapsed`, and diff comments (`# [!code ++]` / `# [!code --]`), rendered with your **Violet Night** theme in dark mode and **Lab Paper Light** in light mode.
- **Mermaid Diagrams:** Use standard ` ```mermaid ` fences — automatically styled from your global CSS tokens and re-themed on Light/Dark switch (zero CDN).

---

## Modular Architecture & Global Design System

- **Single Source of Truth for Colors & Shadows:** [`src/styles/tokens.css`](src/styles/tokens.css) defines every light/dark color, shadow, radius, spacing, z-index, and typography token. Changing a token updates the entire site—including the scrollbar trail, callouts, badges, and Mermaid diagrams. *(Mirror dark theme tokens in `src/config/ogTokens.ts` only for build-time PNG OG cards.)*
- **Reusable Surface Primitives:** [`src/styles/surfaces.css`](src/styles/surfaces.css) provides `.surface-flat`, `.surface-raised`, `.surface-recessed`, `.btn-tactile`, and `.badge`.
- **Site Identity & Live Status:** Edit [`src/config/site.ts`](src/config/site.ts) to update the `"Currently tinkering with"` hero status, ecosystem links, navigation, or socials.
- **Tracks & Maturity Labels:** Edit [`src/config/tracks.ts`](src/config/tracks.ts).

---

## Deployment (GitHub Pages Primary + Instant Failover)

### GitHub Pages (Recommended Primary)
1. Push this repo as a **public** repository (`MsMaryamRezaee/lab`).
2. In GitHub **Settings → Pages**, set **Source** to **GitHub Actions**.
3. In your Cloudflare DNS for `maryamrezaee.me`, add a `CNAME` record:
   - **Name:** `lab`
   - **Target:** `msmaryamrezaee.github.io`
   - **Proxy status:** **DNS only (Grey cloud)** *(avoids Cloudflare-specific ISP throttling while keeping custom-domain protection)*
4. Pushing to `main` triggers `.github/workflows/deploy.yml` automatically.

### 2-Minute Failover (Cloudflare Pages or Codeberg Pages)
Because `dist/` is 100% static HTML/CSS/JS with **zero external CDN dependencies**, you can deploy the exact same repo to **Cloudflare Pages** (`Build command: npm run build`, `Output directory: dist`, `public/_headers` already included) or mirror `dist/` to **Codeberg Pages** without changing a single line of code.
