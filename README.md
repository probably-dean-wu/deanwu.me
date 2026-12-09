# deanwu.me

My personal portfolio website, built with [React](https://react.dev/), [React Router](https://reactrouter.com/), and [Vite](https://vite.dev/), styled with plain CSS (no UI framework).

The source for this website is made with the intentions of personal use and not be a template or theme. Feel free to take any inspirations from this website but it was made without considering being cloned or deployed.

## Running locally

Requires Node.js.

```bash
npm install
npm start        # dev server at http://localhost:3000
npm run build    # production build into build/
npm run preview  # serve the production build
```

## Build output

`npm run build` runs Vite, then `scripts/prerender.mjs`, which writes every page's finished HTML into `build/` (`about.html` is served at `/about` by `build/.htaccess`), so search engines and AI agents that don't run JavaScript still get the whole page. React takes over that HTML in the browser. The script also writes, from the page list in `src/site.js`:

- `404.html`, which any other address gets with a 404 status
- a Markdown copy of each page (`about.md`, and `index.html.md` for the home page), also served at the page's own address to requests with `Accept: text/markdown`
- `sitemap.xml`, with the date each page last changed (from git: the newest commit to the page's file and everything it imports), and `llms.txt`
- a `Link` header for each page in `.htaccess`, pointing to its Markdown copy and to `llms.txt`
- `mcp.php`, given the page list, and the card that describes it at `.well-known/mcp/server-card.json`

To add a page, add it to `src/site.js` (title, description) and to `routes` in `src/App.jsx`; the build stops with an error if the two lists differ or a page does not have exactly one `<h1>`.

## For AI agents

Besides the Markdown copies and `llms.txt`, agents can use the site's tools in two ways. Both list the pages, return any page as Markdown and give contact details, and both take their tool descriptions from `src/site.js`:

- **WebMCP**, for an agent working in the visitor's browser: `src/components/AgentTools.jsx` registers the tools when the page loads.
- **An MCP server** at `https://deanwu.me/mcp`, for agents such as Claude Desktop: `public/mcp.php`, a small read-only PHP script that the web host runs. It speaks MCP 2026-07-28 and the earlier versions that start with `initialize`. Its card is at `/.well-known/mcp/server-card.json`. Raise `version` in `mcpServer` (`src/site.js`) when the tools change. `npm start` and `npm run preview` don't run PHP; to try it locally, serve `build/` with Apache and PHP (for example the `php:8.3-apache` Docker image with `mod_rewrite` and `AllowOverride All`).

## Resume

The resume is written in LaTeX at `resume/resume.tex`. The site serves a compiled copy, so after editing it run:

```bash
npm run resume
```

This compiles `public/Dean_Wu_Resume.pdf` and renders `public/resume-preview.webp`, the image shown in the site's resume preview. It needs `pdflatex` from a LaTeX distribution such as [MiKTeX](https://miktex.org/) (`winget install MiKTeX.MiKTeX` on Windows).

The resume page itself (`src/pages/Resume.jsx`) is a longer, more detailed version and is edited by hand.

## Project structure

```
src/
  pages/       one component per route (Home, About, Projects, Resume, ...)
  site.js      the list of pages with their titles and descriptions, and structured data
  components/  shared layout pieces (Navbar, Footer, Page, ...)
  data/        project, experience and award listings
  images/      images bundled by Vite
  index.css    all site styles
public/        files served as-is (resume PDF, favicons, .htaccess, mcp.php)
resume/        LaTeX source of the resume
scripts/       build-resume.mjs (`npm run resume`) and prerender.mjs (part of `npm run build`)
```
