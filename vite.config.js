import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Only for the build of what browsers load. The build also makes a copy of the app for Node that writes each page's
// HTML (scripts/prerender.mjs), and that copy has no index.html or .htaccess to change.
const browserBuild = (config, { command, isSsrBuild }) => command === 'build' && !isSsrBuild;

// The stylesheet is small, so put it straight into the page instead of making the browser fetch it before painting.
const inlineCss = {
  name: 'inline-css',
  apply: browserBuild,
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      for (const [file, asset] of Object.entries(bundle)) {
        if (!file.endsWith('.css')) continue;
        html = html.replace(new RegExp(`<link rel="stylesheet"[^>]*href="/${file}"[^>]*>`), () => `<style>${asset.source}</style>`);
        delete bundle[file];
      }
      return html;
    },
  },
};

// Content Security Policy: the list of what a page of this site may load and run. Everything comes from the site
// itself. The two inline parts of index.html (the theme script, and the stylesheet from inlineCss above) are allowed
// by fingerprint, a SHA-256 hash of their text, so the browser refuses any other inline script or style. That is
// what someone who managed to inject content into a page would need to run.
// Once the build has written its files, this works out the fingerprints and puts the finished policy in two places:
// the header in build/.htaccess, and a <meta> tag in build/index.html that still applies if the header goes missing.
// scripts/prerender.mjs then copies build/index.html into every page, tag included; the only inline script it adds
// is structured data (JSON-LD), which browsers never run, so the policy needs no fingerprint for it.
// To load something from another site later (fonts, an embed, analytics), add that site to the matching line below.
const contentSecurityPolicy = () => {
  let outDir;

  // Browsers fingerprint the text between the tags, after reading Windows line endings as plain ones.
  const fingerprints = (html, inlineTags) =>
    [...html.matchAll(inlineTags)]
      .map(([, text]) => `'sha256-${createHash('sha256').update(text.replace(/\r\n?/g, '\n')).digest('base64')}'`)
      .join(' ');

  return {
    name: 'content-security-policy',
    apply: browserBuild,
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      const htmlFile = resolve(outDir, 'index.html');
      const htaccessFile = resolve(outDir, '.htaccess');
      const html = readFileSync(htmlFile, 'utf8');
      const htaccess = readFileSync(htaccessFile, 'utf8');

      const policy = [
        "default-src 'none'",
        `script-src 'self' ${fingerprints(html, /<script\b(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi)}`,
        `style-src 'self' ${fingerprints(html, /<style\b[^>]*>([\s\S]*?)<\/style>/gi)}`,
        "img-src 'self'",
        "font-src 'self'",
        "media-src 'self'",
        "manifest-src 'self'",
        "connect-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
      ].join('; ');

      // The tag goes right after the charset line, so it is in force before anything else in the page is read.
      const tag = `<meta http-equiv="Content-Security-Policy" content="${policy}" />`;
      const htmlWithTag = html.replace(/<meta charset=[^>]*>/i, (charset) => `${charset}\n    ${tag}`);
      if (htmlWithTag === html) throw new Error('index.html has no <meta charset> line to put the Content-Security-Policy after.');
      if (!htaccess.includes('CSP_FROM_BUILD')) throw new Error('public/.htaccess has no CSP_FROM_BUILD to replace with the Content-Security-Policy.');

      writeFileSync(htmlFile, htmlWithTag);
      // Only a header can forbid showing the site inside a frame, so that part is added here and not in the tag.
      writeFileSync(htaccessFile, htaccess.replace('CSP_FROM_BUILD', () => `${policy}; frame-ancestors 'none'`));
    },
  };
};

// Keeps the old commands and folders: `npm start` serves on port 3000, `npm run build` writes to build/.
export default defineConfig({
  plugins: [react(), inlineCss, contentSecurityPolicy()],
  // The footer's copyright year in the HTML the build writes (see Footer.jsx).
  define: { __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()) },
  server: { port: 3000 },
  // assetsInlineLimit 0: never bake small images into the JavaScript, which would delay the first paint.
  build: { outDir: 'build', assetsInlineLimit: 0 },
});
