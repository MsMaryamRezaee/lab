import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const violetNightPath = fileURLToPath(new URL('./src/styles/themes/violet-night.json', import.meta.url));
const labPaperLightPath = fileURLToPath(new URL('./src/styles/themes/lab-paper-light.json', import.meta.url));
const publicDirPath = fileURLToPath(new URL('./public', import.meta.url));

const violetNight = JSON.parse(fs.readFileSync(violetNightPath, 'utf8'));

const labPaperLight = JSON.parse(fs.readFileSync(labPaperLightPath, 'utf8'));

/**
 * Restart Astro dev server when Shiki theme JSON files change
 * (since they are loaded via fs.readFileSync at config evaluation time).
 */
function devWatchThemeFiles() {
  return {
    name: 'lab-watch-shiki-themes',
    hooks: {
      'astro:config:setup': ({ command, addWatchFile }) => {
        if (command !== 'dev') return;
        addWatchFile(violetNightPath);
        addWatchFile(labPaperLightPath);
      },
    },
  };
}

/**
 * Trigger a full reload in dev when static assets under public/ change
 * (Vite does not emit HMR reload events for public/ files by default).
 */
function vitePublicReload() {
  return {
    name: 'lab-public-reload',
    apply: 'serve',
    configureServer(server) {
      const norm = (p) => {
        const resolved = path.resolve(p);
        return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
      };
      const publicDirNorm = norm(publicDirPath) + path.sep;
      const onPublicChange = (filePath) => {
        if (norm(filePath).startsWith(publicDirNorm)) {
          server.ws.send({ type: 'full-reload', path: '*' });
        }
      };
      server.watcher.on('change', onPublicChange);
      server.watcher.on('add', onPublicChange);
      server.watcher.on('unlink', onPublicChange);
    },
  };
}

/**
 * Tiny remark plugin that converts ```mermaid code blocks into
 * semantic theme-adaptive containers handled by src/scripts/mermaid.ts
 * (zero external CDN requests, dynamic light/dark token theming).
 */
function remarkMermaidShell() {
  return (tree) => {
    const walk = (node) => {
      if (!node || !Array.isArray(node.children)) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (child.type === 'code' && child.lang === 'mermaid') {
          const escaped = String(child.value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
          node.children[i] = {
            type: 'html',
            value: `<div class="mermaid-shell" data-mermaid data-mermaid-source="${escaped}"><pre class="mermaid-fallback">${escaped}</pre></div>`,
          };
        } else {
          walk(child);
        }
      }
    };
    walk(tree);
  };
}

/**
 * Parses line highlight syntax like `{2,4-6}` from fenced code meta strings.
 */
function parseHighlightLines(meta) {
  const lines = new Set();
  const match = meta.match(/\{([\d,\s-]+)\}/);
  if (!match) return lines;
  for (const part of match[1].split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.includes('-')) {
      const [start, end] = trimmed.split('-').map((n) => parseInt(n.trim(), 10));
      if (!Number.isNaN(start) && !Number.isNaN(end)) {
        for (let i = start; i <= end; i++) lines.add(i);
      }
    } else {
      const n = parseInt(trimmed, 10);
      if (!Number.isNaN(n)) lines.add(n);
    }
  }
  return lines;
}

/**
 * Shiki transformer for filename headers (title="..."), collapsed flag,
 * line highlight ranges ({2,4-6}), and inline diff comments ([!code ++] / [!code --]).
 */
const labCodeTransformer = {
  name: 'lab-code-meta',
  preprocess(code) {
    const diffAdd = new Set();
    const diffRemove = new Set();
    const cleaned = code
      .split('\n')
      .map((line, idx) => {
        const lineNo = idx + 1;
        if (/\[\!code \+\+\]/.test(line)) {
          diffAdd.add(lineNo);
          return line.replace(/\s*(?:\/\/|#|--)\s*\[\!code \+\+\]\s*$/, '');
        }
        if (/\[\!code --\]/.test(line)) {
          diffRemove.add(lineNo);
          return line.replace(/\s*(?:\/\/|#|--)\s*\[\!code --\]\s*$/, '');
        }
        return line;
      })
      .join('\n');

    this.meta.__diffAdd = diffAdd;
    this.meta.__diffRemove = diffRemove;
    this.meta.__highlightLines = parseHighlightLines(this.options.meta?.__raw ?? '');
    return cleaned;
  },
  pre(node) {
    const raw = this.options.meta?.__raw ?? '';
    const titleMatch = raw.match(/title="([^"]+)"/);
    if (titleMatch) {
      node.properties['data-title'] = titleMatch[1];
    }
    if (/\bcollapsed\b/.test(raw)) {
      node.properties['data-collapsed'] = 'true';
    }
    if (this.options.lang) {
      node.properties['data-lang'] = this.options.lang;
    }
  },
  line(node, lineNo) {
    const classes = Array.isArray(node.properties.class)
      ? node.properties.class
      : typeof node.properties.class === 'string'
        ? node.properties.class.split(' ')
        : ['line'];

    if (this.meta.__highlightLines?.has(lineNo)) {
      classes.push('highlighted');
    }
    if (this.meta.__diffAdd?.has(lineNo)) {
      classes.push('diff', 'add');
    }
    if (this.meta.__diffRemove?.has(lineNo)) {
      classes.push('diff', 'remove');
    }
    node.properties.class = classes.join(' ');
  },
};

export default defineConfig({
  site: 'https://lab.maryamrezaee.me',
  server: {
    host: '127.0.0.1',
    port: 4321,
  },
  integrations: [mdx(), sitemap(), devWatchThemeFiles()],
  vite: {
    plugins: [vitePublicReload()],
  },
  markdown: {
    remarkPlugins: [remarkMath, remarkMermaidShell],
    rehypePlugins: [rehypeKatex],
    shikiConfig: {
      themes: {
        light: labPaperLight,
        dark: violetNight,
      },
      defaultColor: 'light',
      wrap: false,
      transformers: [labCodeTransformer],
    },
  },
});
