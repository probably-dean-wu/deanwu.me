import { canonicalUrl, fullTitle, markdownPath, structuredData } from './site';

// JSON inside a <script> block. "<" is escaped so the text can never close the tag early.
const jsonForScript = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

// The page-specific tags in <head>, besides the title and description: the page's own address, its Markdown copy,
// and its structured data. The build writes them into each page's HTML; data-head marks them so applyHead can
// swap them when the visitor moves to another page. The JSON-LD block is data, not code: the browser never runs
// it, so the Content-Security-Policy doesn't need its fingerprint.
export function headHtml(page) {
  if (!page.path) return '<meta name="robots" content="noindex" data-head />';
  return [
    `<link rel="canonical" href="${canonicalUrl(page)}" data-head />`,
    `<link rel="alternate" type="text/markdown" href="${markdownPath(page)}" data-head />`,
    `<script type="application/ld+json" data-head>${jsonForScript(structuredData(page))}</script>`,
  ].join('\n    ');
}

// Keeps <head> in step with the page after moving between pages in the browser.
export function applyHead(page) {
  document.title = fullTitle(page);
  document.querySelector('meta[name="description"]')?.setAttribute('content', page.description);
  document.head.querySelectorAll('[data-head]').forEach((tag) => tag.remove());
  document.head.insertAdjacentHTML('beforeend', headHtml(page));
}
