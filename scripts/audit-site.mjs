#!/usr/bin/env node
/**
 * Automated Design-System, Anti-Filtering & Build Verification Audit
 * Run via: npm run audit:tokens (after npm run build)
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const ALLOWED_COLOR_FILES = new Set([
  path.normalize(path.join(SRC, 'styles', 'tokens.css')),
  path.normalize(path.join(SRC, 'config', 'ogTokens.ts')),
]);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

let failures = 0;
function pass(msg) {
  console.log(`  [PASS] ${msg}`);
}
function fail(msg) {
  failures++;
  console.error(`  [FAIL] ${msg}`);
}

console.log('\n=== 1. Global Design-Token Audit (Zero Hardcoded Colors in src/) ===');
const colorRegex = /(?<![&\w-])(?:#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|(?:rgba?|hsla?)\s*\()/g;
const srcFiles = walk(SRC).filter((f) => /\.(astro|css|ts|tsx)$/.test(f));

let hardcodedHits = [];
for (const file of srcFiles) {
  const norm = path.normalize(file);
  if (ALLOWED_COLOR_FILES.has(norm)) continue;
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    // Skip comments and URL hash anchors like href="#main-content" or #id selectors inside JS/CSS
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
    const stripped = line
      .replace(/href\s*=\s*["']#[^"']*["']/g, '')
      .replace(/url\(\s*["']?#[^"')]*["']?\s*\)/g, '')
      .replace(/getElementById\([^)]*\)/g, '')
      .replace(/querySelector(?:All)?\([^)]*\)/g, '')
      .replace(/targetSelector\s*=\s*["']#[^"']*["']/g, '')
      .replace(/#[\w-]+\s*\{/g, '')
      .replace(/--[\w-]+/g, '');
    const matches = stripped.match(colorRegex);
    if (matches) {
      // Ignore pure hex-like false positives such as CSS ID selectors like #home-post-feed
      const realColors = matches.filter((m) => {
        if (!m.startsWith('#')) return true;
        return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(m);
      });
      if (realColors.length > 0) {
        hardcodedHits.push(`${path.relative(ROOT, file)}:${idx + 1} -> ${realColors.join(', ')}`);
      }
    }
  });
}

if (hardcodedHits.length === 0) {
  pass(`Scanned ${srcFiles.length} source files — 0 hardcoded color values outside tokens.css / ogTokens.ts`);
} else {
  fail(`Found ${hardcodedHits.length} hardcoded color occurrence(s):`);
  hardcodedHits.forEach((h) => console.error(`         ${h}`));
}

console.log('\n=== 2. Built Routes, Feeds, OG PNGs & Pagefind Index ===');
const requiredArtifacts = [
  'index.html',
  'posts/index.html',
  'posts/ebm-energy-landscapes/index.html',
  'posts/pocket-eink-desk-monitor/index.html',
  'posts/academic-terminal-reading-stack/index.html',
  'tracks/index.html',
  'tracks/research/index.html',
  'tracks/guides/index.html',
  'tracks/builds/index.html',
  'tracks/workflows/index.html',
  'tracks/snippets/index.html',
  'tracks/research/rss.xml',
  'tracks/guides/rss.xml',
  'tracks/builds/rss.xml',
  'tracks/workflows/rss.xml',
  'tracks/snippets/rss.xml',
  'tags/index.html',
  'series/index.html',
  'series/ebm-field-notes/index.html',
  'about/index.html',
  '404.html',
  'rss.xml',
  'sitemap-index.xml',
  'CNAME',
  '_headers',
  'robots.txt',
  'favicon/logo.svg',
  'og/default.png',
  'og/ebm-energy-landscapes.png',
  'og/pocket-eink-desk-monitor.png',
  'og/academic-terminal-reading-stack.png',
  'pagefind/pagefind.js',
];

for (const rel of requiredArtifacts) {
  const full = path.join(DIST, rel);
  if (!fs.existsSync(full)) {
    fail(`Missing build artifact: dist/${rel}`);
  } else if (rel.endsWith('.png')) {
    const buf = fs.readFileSync(full);
    const isPng = buf.length > 1000 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    if (isPng) pass(`Valid PNG (${(buf.length / 1024).toFixed(1)} KB): dist/${rel}`);
    else fail(`Invalid or tiny PNG: dist/${rel}`);
  } else {
    pass(`Exists: dist/${rel}`);
  }
}

console.log('\n=== 3. Zero-External-CDN Audit (Anti-Filtering Check) ===');
const distWebFiles = walk(DIST).filter((f) => /\.(html|css)$/.test(f));
const externalAssetRegex = /(?:src|href)\s*=\s*["']https?:\/\/(?:fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|cdn\.jsdelivr|unpkg\.com|kit\.fontawesome|giscus\.app)/gi;
const cssExternalUrlRegex = /url\(\s*["']?https?:\/\//gi;

let externalHits = [];
for (const file of distWebFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const m1 = content.match(externalAssetRegex);
  const m2 = file.endsWith('.css') ? content.match(cssExternalUrlRegex) : null;
  if (m1) externalHits.push(`${path.relative(ROOT, file)} -> ${m1.join(', ')}`);
  if (m2) externalHits.push(`${path.relative(ROOT, file)} -> ${m2.join(', ')}`);
}

if (externalHits.length === 0) {
  pass(`Scanned ${distWebFiles.length} built HTML/CSS files — 0 external CDN asset requests`);
} else {
  fail(`Found external CDN references:`);
  externalHits.forEach((h) => console.error(`         ${h}`));
}

console.log('\n=== 4. Feature & Content Verification ===');
const ebmHtml = fs.existsSync(path.join(DIST, 'posts/ebm-energy-landscapes/index.html'))
  ? fs.readFileSync(path.join(DIST, 'posts/ebm-energy-landscapes/index.html'), 'utf8')
  : '';
const einkHtml = fs.existsSync(path.join(DIST, 'posts/pocket-eink-desk-monitor/index.html'))
  ? fs.readFileSync(path.join(DIST, 'posts/pocket-eink-desk-monitor/index.html'), 'utf8')
  : '';
const wkfHtml = fs.existsSync(path.join(DIST, 'posts/academic-terminal-reading-stack/index.html'))
  ? fs.readFileSync(path.join(DIST, 'posts/academic-terminal-reading-stack/index.html'), 'utf8')
  : '';

const checks = [
  ['KaTeX build-time math rendered', ebmHtml.includes('katex-display') && ebmHtml.includes('katex-mathml')],
  ['Shiki Violet Night dual-theme code blocks rendered', ebmHtml.includes('astro-code') && ebmHtml.includes('--shiki-dark')],
  ['Mermaid theme-adaptive shells rendered', ebmHtml.includes('data-mermaid') && einkHtml.includes('data-mermaid')],
  ['Interactive EBM EnergyDemo island rendered', ebmHtml.includes('data-energy-demo')],
  ['Tufte Sidenotes rendered', ebmHtml.includes('data-sidenote-trigger')],
  ['Collapsible BibTeX Cite card rendered', ebmHtml.includes('data-copy-bibtex') && ebmHtml.includes('@misc{')],
  ['Before/After CompareSlider rendered', einkHtml.includes('data-compare-slider')],
  ['Image Lightbox Figure rendered', einkHtml.includes('data-lightbox-src')],
  ['Resource/Bookmark Cards rendered', wkfHtml.includes('resource-card')],
  ['Zero comments widgets (Giscus/Disqus)', !ebmHtml.includes('giscus') && !ebmHtml.includes('disqus')],
];

for (const [label, ok] of checks) {
  if (ok) pass(label);
  else fail(label);
}

console.log('\n' + (failures === 0 ? 'ALL AUDITS PASSED!' : `AUDIT FAILED with ${failures} issue(s).`));
process.exit(failures === 0 ? 0 : 1);
