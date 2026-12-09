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
- `sitemap.xml` and `llms.txt`
- a `Link` header for each page in `.htaccess`, pointing to its Markdown copy and to `llms.txt`

To add a page, add it to `src/site.js` (title, description) and give it a `<Route>` in `src/App.jsx`; the build stops with an error if the two don't match or a page doesn't have exactly one `<h1>`.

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
public/        files served as-is (resume PDF, favicons, .htaccess)
resume/        LaTeX source of the resume
scripts/       build-resume.mjs (`npm run resume`) and prerender.mjs (part of `npm run build`)
```
