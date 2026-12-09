// Runs after `vite build` (see "build" in package.json). It writes each page's finished HTML into build/, so that
// search engines and AI agents, which mostly don't run JavaScript, get the whole page and not an empty shell.
// React then takes over that HTML in the browser (src/index.jsx).
//
// It also writes the files that describe the site to agents, all from the page list in src/site.js:
//   about.html, ...   each page, served at /about by build/.htaccess
//   404.html          what any other address gets, with a 404 status
//   about.md, ...     a Markdown copy of each page (/index.html.md for the home page)
//   sitemap.xml       the address of every page and when it last changed, for search engines
//   llms.txt          a short guide to the site for language models (https://llmstxt.org)
//   .htaccess         a Link header on each page pointing to its Markdown copy and llms.txt
//   mcp.php           the MCP server at /mcp, given the list of pages and tools
//   .well-known/mcp/server-card.json and .well-known/ai-catalog.json, which tell agents where that server is
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import TurndownService from 'turndown';

const root = resolve(import.meta.dirname, '..');
const out = resolve(root, 'build');
const serverOut = resolve(root, 'build-ssr');

// A copy of the app that runs in Node, made with the same Vite settings, so image addresses match the real build.
// It is only needed while this script runs. While making it, Vite reports which files each file imports; that
// says which files make up each page (see "When each page last changed" below).
const importsOf = new Map();
process.on('exit', () => rmSync(serverOut, { recursive: true, force: true }));
await build({
  root,
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.jsx', outDir: serverOut, emptyOutDir: true, copyPublicDir: false },
  plugins: [{ name: 'record-imports', moduleParsed: (info) => importsOf.set(info.id, info.importedIds) }],
});
const app = await import(pathToFileURL(resolve(serverOut, 'entry-server.js')).href);
const { pages, notFound, person, siteUrl, fullTitle, canonicalUrl, markdownPath, headHtml, render, routePaths } = app;
const { mcpServer, readTools, pageList, contactDetails, sourceUrl } = app;

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fileFor = (page) => (page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`);
const write = (file, text) => writeFileSync(resolve(out, file), text);
const fail = (message) => {
  throw new Error(`prerender: ${message}`);
};

// build/index.html is the page Vite made, with an empty <div id="root">. Every page starts as a copy of it.
const template = readFileSync(resolve(out, 'index.html'), 'utf8');
for (const part of ['<title>Dean Wu</title>', '<meta name="description"', '<div id="root"></div>', '</head>']) {
  if (!template.includes(part)) fail(`build/index.html has no ${part}.`);
}

function pageHtml(page, appHtml) {
  return template
    .replace('<title>Dean Wu</title>', () => `<title>${escapeHtml(fullTitle(page))}</title>`)
    .replace(/<meta name="description" content="[^"]*"/, () => `<meta name="description" content="${escapeHtml(page.description)}"`)
    .replace('</head>', () => `  ${headHtml(page)}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);
}

// Every page must have exactly one <h1>.
function checkPage(name, appHtml) {
  const headings = appHtml.match(/<h1[\s>]/g) ?? [];
  if (headings.length !== 1) fail(`${name} has ${headings.length} <h1> headings instead of one.`);
}

// --- Pages -------------------------------------------------------------------------------------------------------

// The pages in src/site.js and the addresses in `routes` in src/App.jsx must be the same list.
const listed = pages.map((page) => page.path);
for (const path of routePaths) if (!listed.includes(path)) fail(`${path} is in App.jsx but not in src/site.js.`);
for (const path of listed) if (!routePaths.includes(path)) fail(`${path} is in src/site.js but not in App.jsx.`);

const rendered = pages.map((page) => {
  const appHtml = render(page.path);
  checkPage(page.path, appHtml);
  write(fileFor(page), pageHtml(page, appHtml));
  return { page, appHtml };
});

const missingHtml = render('/this-page-does-not-exist');
checkPage('the 404 page', missingHtml);
write('404.html', pageHtml(notFound, missingHtml));

// --- Markdown copies ---------------------------------------------------------------------------------------------

const turndown = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced' });
// Decorative images (empty alt text) say nothing in Markdown.
turndown.addRule('decorativeImage', {
  filter: (node) => node.nodeName === 'IMG' && !node.getAttribute('alt'),
  replacement: () => '',
});
turndown.addRule('video', {
  filter: 'video',
  replacement: (content, node) => `\n\n[Video](${node.getAttribute('src')})\n\n`,
});
// Items the page lays out side by side with no space between them (a row of links, a job title and its place, a
// title and its date) get a " · " between them.
const separator = (node) => {
  if (!node.previousElementSibling) return '';
  const parent = node.parentNode;
  const sideBySide = ['quick-links', 'card-links', 'entry-sub'].some((name) => parent.classList?.contains(name));
  return sideBySide || (parent.nodeName === 'LI' && node.classList.contains('date')) ? ' · ' : '';
};
turndown.addRule('sideBySide', {
  filter: (node) => node.nodeName !== 'A' && separator(node) !== '',
  replacement: (content, node) => separator(node) + content,
});
// Links lose the ↗ and → arrows the site puts after them.
turndown.addRule('link', {
  filter: (node) => node.nodeName === 'A' && node.getAttribute('href'),
  replacement: (content, node) =>
    `${separator(node)}[${content.replace(/\s*[↗→]\s*$/, '').trim()}](${node.getAttribute('href')})`,
});
// Award cards: the name in bold, then the year and a link to the picture of the certificate.
turndown.addRule('award', {
  filter: (node) => node.nodeName === 'BUTTON' && node.classList.contains('award'),
  replacement: (content, node) => {
    const image = node.querySelector('img');
    const year = node.querySelector('.eyebrow')?.textContent;
    return `\n- **${node.querySelector('strong').textContent}** (${year}): [picture](${image.getAttribute('src')})`;
  },
});
// Lists of specs (<dl>): one line each, "- **CPU:** Intel i9-12900K".
turndown.addRule('term', { filter: 'dt', replacement: (content) => `\n- **${content.trim()}:** ` });
turndown.addRule('definition', { filter: 'dd', replacement: (content) => content.trim().replace(/\s*\n\s*/g, ' ') });
// The notes put some lists straight inside another list, between its items, instead of inside an item. Browsers
// show them indented under the item before, so the Markdown does too, and the items around them keep counting 1, 2, 3.
const isList = (node) => node && (node.nodeName === 'UL' || node.nodeName === 'OL');
turndown.addRule('listInList', {
  filter: (node) => isList(node) && isList(node.parentNode),
  replacement: (content) => `${content.replace(/^\n+|\n+$/g, '').replace(/^/gm, '    ')}\n`,
});
turndown.addRule('listItem', {
  filter: 'li',
  replacement: (content, node) => {
    const parent = node.parentNode;
    const number = Array.prototype.filter.call(parent.children, (child) => child.nodeName === 'LI').indexOf(node) + 1;
    const prefix = parent.nodeName === 'OL' ? `${number}.  ` : '-   ';
    const text = content.replace(/^\n+/, '').replace(/\n+$/, '\n').replace(/\n/gm, '\n    ');
    return prefix + text + (node.nextSibling && !/\n$/.test(text) ? '\n' : '');
  },
});
// Buttons that only work in the browser (the resume preview) have no text worth keeping.
turndown.remove((node) => node.nodeName === 'BUTTON' && !node.classList.contains('award'));

const yaml = (fields) => `---\n${Object.entries(fields).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n\n`;
const contactLine = [
  `[${person.name}](${siteUrl}/)`,
  `[${person.email}](mailto:${person.email})`,
  ...person.profiles.map((profile) => `[${profile.name}](${profile.url})`),
].join(' · ');

for (const { page, appHtml } of rendered) {
  const main = appHtml.match(/<main\b[^>]*>[\s\S]*<\/main>/)?.[0] ?? fail(`${page.path} has no <main>.`);
  // Addresses on this site are written out in full, so they still work when the Markdown is read elsewhere.
  const absolute = main.replace(/(href|src)="\//g, `$1="${siteUrl}/`);
  const body = turndown.turndown(absolute);
  const front = { title: fullTitle(page), description: page.description, url: canonicalUrl(page) };
  write(markdownPath(page).slice(1), `${yaml(front)}${body}\n\n* * *\n\n${contactLine}\n`);
}

// --- When each page last changed ---------------------------------------------------------------------------------

// A page is its component in src/pages plus everything that imports (lists of projects, images, ...). It last
// changed on the date of the newest commit that touched any of those files, or today if one has changes not yet
// committed. src/site.js doesn't count: it holds every page's title, so a change there would date them all.
// The dates go into sitemap.xml as <lastmod>, which tells search engines and agents what to fetch again.

// Which file each address's page comes from, read from the imports and `routes` in App.jsx.
const appSource = readFileSync(resolve(root, 'src/App.jsx'), 'utf8');
const importedFrom = Object.fromEntries(
  [...appSource.matchAll(/^import (\w+) from '(\.\/pages\/[^']+)';/gm)].map(([, name, from]) => [name, from])
);
const routesSource = appSource.match(/export const routes = \{([\s\S]*?)\};/)?.[1] ?? fail('App.jsx has no `routes`.');
const pageComponent = Object.fromEntries([...routesSource.matchAll(/'([^']+)': (\w+)/g)].map(([, path, name]) => [path, name]));

// Module IDs from Vite are full paths with forward slashes, sometimes followed by ?query.
const sourceFile = (id) => (id.startsWith('\0') ? null : relative(root, id.replace(/\?.*$/, '')).replace(/\\/g, '/'));
const moduleIds = [...importsOf.keys()];
function filesOfPage(path) {
  const from = importedFrom[pageComponent[path]] ?? fail(`App.jsx imports no page for ${path} from ./pages.`);
  const start = moduleIds.find((id) => sourceFile(id)?.replace(/\.jsx?$/, '') === `src/${from.slice(2)}`);
  if (!start) fail(`Vite did not report the file of ${path} (${from}).`);
  const files = new Set();
  const visit = (id) => {
    const file = sourceFile(id);
    if (!file || !file.startsWith('src/') || file === 'src/site.js' || files.has(file)) return;
    files.add(file);
    (importsOf.get(id) ?? []).forEach(visit);
  };
  visit(start);
  return [...files];
}

// Git can only date files if the build has the whole history. A copy cloned with only the latest commit
// (--depth 1, common on build servers) is fetched in full first. Without history, sitemap.xml has no dates.
const git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 120000 }).trim();
function historyAvailable() {
  try {
    if (git('rev-parse', '--is-shallow-repository') === 'true') git('fetch', '--unshallow', '--quiet');
    return git('rev-parse', '--is-shallow-repository') === 'false';
  } catch {
    return false;
  }
}
const today = new Date().toISOString().slice(0, 10);
const lastChanged = new Map();
if (historyAvailable()) {
  for (const page of pages) {
    const files = filesOfPage(page.path);
    const uncommitted = git('status', '--porcelain', '--', ...files) !== '';
    lastChanged.set(page.path, (uncommitted ? '' : git('log', '-1', '--format=%cI', '--', ...files).slice(0, 10)) || today);
  }
} else {
  console.warn('prerender: no git history here, so sitemap.xml has no <lastmod> dates.');
}

// --- sitemap.xml and llms.txt ------------------------------------------------------------------------------------

const lastmod = (page) => (lastChanged.has(page.path) ? `<lastmod>${lastChanged.get(page.path)}</lastmod>` : '');
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((page) => `  <url><loc>${canonicalUrl(page)}</loc>${lastmod(page)}</url>`)
    .join('\n')}\n</urlset>\n`
);

const sections = [...new Set(pages.map((page) => page.section))];
const linkLine = (page) => `- [${page.path === '/' ? 'Home' : page.title}](${siteUrl}${markdownPath(page)}): ${page.description}`;
write(
  'llms.txt',
  `# ${person.name}

> Personal website of ${person.name}, a ${person.summary.charAt(0).toLowerCase()}${person.summary.slice(1)} It has his projects, experience, awards, resume and study notes.

Every page is also available as Markdown. The links below go to the Markdown copies; a page's usual address (such as ${siteUrl}/about) gives the same Markdown to requests with \`Accept: text/markdown\`.

Contact: [${person.email}](mailto:${person.email}). Profiles: ${person.profiles.map((profile) => `[${profile.name}](${profile.url})`).join(', ')}.

Agents can also connect to the read-only MCP server at ${mcpServer.url} (Streamable HTTP, no sign-in; [server card](${mcpServer.cardUrl})), which lists the pages and returns any of them as Markdown.
${sections
  .map((section) => {
    const lines = pages.filter((page) => page.section === section).map(linkLine);
    if (section === 'Optional') lines.push(`- [Resume (PDF)](${siteUrl}/Dean_Wu_Resume.pdf): The one-page resume as a PDF.`);
    return `\n## ${section}\n\n${lines.join('\n')}\n`;
  })
  .join('')}`
);

// --- The MCP server ----------------------------------------------------------------------------------------------

// Its card (https://github.com/modelcontextprotocol/experimental-ext-server-card): who it is and where to connect.
// It is also served at /mcp/server-card (see public/.htaccess), and listed in an AI Catalog, the file agents
// check to find the servers on a domain. The v1 card format leaves capabilities to the live server, but tools that
// follow the earlier SEP-1649 draft look for them in the card, so they are added too: the same ones mcp.php gives.
const writeJson = (file, data) => {
  mkdirSync(dirname(resolve(out, file)), { recursive: true });
  write(file, `${JSON.stringify(data, null, 2)}\n`);
};
const cardFile = new URL(mcpServer.cardUrl).pathname.slice(1);
writeJson(cardFile, {
  $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  name: mcpServer.name,
  version: mcpServer.version,
  title: mcpServer.title,
  description: mcpServer.description,
  websiteUrl: `${siteUrl}/`,
  repository: { url: sourceUrl, source: 'github', subfolder: 'public' },
  icons: [
    { src: `${siteUrl}/logo192.png`, mimeType: 'image/png', sizes: ['192x192'] },
    { src: `${siteUrl}/favicon.svg`, mimeType: 'image/svg+xml', sizes: ['any'] },
  ],
  remotes: [{ type: 'streamable-http', url: mcpServer.url, supportedProtocolVersions: mcpServer.protocolVersions }],
  capabilities: mcpServer.capabilities,
});
writeJson('.well-known/ai-catalog.json', {
  specVersion: '1.0',
  entries: [
    {
      identifier: `urn:air:${new URL(siteUrl).hostname}:mcp:${mcpServer.name.split('/')[1]}`,
      type: 'application/mcp-server-card+json',
      url: mcpServer.cardUrl,
    },
  ],
});

// mcp.php gets everything it answers with: the tools, the pages and their Markdown files, and the contact details.
const phpFile = resolve(out, 'mcp.php');
const php = readFileSync(phpFile, 'utf8');
const phpPlaceholder = '{"SITE_FROM_BUILD": true}';
if (!php.includes(phpPlaceholder)) fail(`public/mcp.php has no ${phpPlaceholder} to replace.`);
const siteForPhp = JSON.stringify(
  {
    server: mcpServer,
    tools: readTools,
    pages: pages.map((page) => ({ path: page.path, markdownFile: markdownPath(page).slice(1) })),
    pageList: pageList(),
    contact: contactDetails(),
  },
  null,
  2
);
// The JSON sits in a PHP nowdoc that ends at a line reading JSON, which JSON.stringify can never write.
writeFileSync(phpFile, php.replace(phpPlaceholder, () => siteForPhp));

// --- Link headers in .htaccess -----------------------------------------------------------------------------------

// Each page's Link header (RFC 8288) points to its Markdown copy and to llms.txt; each Markdown copy's points back
// to the page. Generated here because the server can't work out a page's Markdown address by itself.
const htaccessFile = resolve(out, '.htaccess');
const htaccess = readFileSync(htaccessFile, 'utf8');
if (!htaccess.includes('# LINK_HEADERS_FROM_BUILD')) fail('public/.htaccess has no # LINK_HEADERS_FROM_BUILD line.');
const linkHeaders = pages
  .map((page) => {
    // One word with no spaces, so .htaccess needs no quotes around it (see the comment in public/.htaccess).
    const pageLinks = `<${markdownPath(page)}>;rel="alternate";type="text/markdown",</llms.txt>;rel="describedby";type="text/plain"`;
    const markdownLinks = `<${canonicalUrl(page)}>;rel="canonical";type="text/html"`;
    return [
      `<Files "${fileFor(page)}">\n    Header set Link ${pageLinks}\n  </Files>`,
      `<Files "${markdownPath(page).slice(1)}">\n    Header set Link ${markdownLinks}\n  </Files>`,
    ].join('\n  ');
  })
  .join('\n  ');
writeFileSync(htaccessFile, htaccess.replace('# LINK_HEADERS_FROM_BUILD', () => linkHeaders));

// --- Checks ------------------------------------------------------------------------------------------------------

// Every file the pages ask for must exist in build/.
for (const file of [...pages.map(fileFor), '404.html']) {
  const html = readFileSync(resolve(out, file), 'utf8');
  for (const [, url] of html.matchAll(/(?:src|href)="(\/[^"#?]*)"/g)) {
    if (url !== '/' && !pages.some((page) => page.path === url) && !existsSync(resolve(out, `.${url}`))) {
      fail(`${file} links to ${url}, which is not in build/.`);
    }
  }
}

console.log(
  `prerender: wrote ${pages.length} pages, 404.html, their Markdown copies, sitemap.xml (${lastChanged.size} dated), ` +
    'llms.txt and the MCP server with its card.'
);
