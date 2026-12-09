import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { pages, person, canonicalUrl, fullTitle, markdownPath } from '../site';

const noInput = { type: 'object', properties: {} };
const pathInput = {
  type: 'object',
  properties: {
    path: { type: 'string', enum: pages.map((page) => page.path), description: 'Path of the page, such as /about.' },
  },
  required: ['path'],
};

function findPage(path) {
  const page = pages.find((p) => p.path === path);
  if (!page) throw new Error(`There is no page at ${path}. Call list_pages to see the pages.`);
  return page;
}

// WebMCP (https://webmachinelearning.github.io/webmcp/): tools that an AI agent working in the visitor's browser can
// call, instead of reading the screen. Only browsers with WebMCP turned on have document.modelContext (early
// versions used navigator.modelContext); everywhere else this does nothing. The tools read this site's own pages
// or move between them, nothing else.
export default function AgentTools() {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(() => {
    const modelContext = document.modelContext ?? navigator.modelContext;
    if (!modelContext?.registerTool) return;

    const tools = [
      {
        name: 'list_pages',
        description: "List the pages of Dean Wu's personal website, with each page's path, title, description and address.",
        inputSchema: noInput,
        annotations: { readOnlyHint: true },
        execute: async () =>
          JSON.stringify(
            pages.map((page) => ({
              path: page.path,
              title: fullTitle(page),
              description: page.description,
              url: canonicalUrl(page),
            }))
          ),
      },
      {
        name: 'read_page',
        description: 'Get the full text of one page of this website as Markdown.',
        inputSchema: pathInput,
        annotations: { readOnlyHint: true },
        execute: async ({ path }, { signal } = {}) => {
          // The Markdown copies are made by the build, so the dev server (npm start) has none.
          const response = await fetch(markdownPath(findPage(path)), { signal });
          if (!response.ok || !response.headers.get('content-type')?.startsWith('text/markdown')) {
            throw new Error(`Could not load the Markdown copy of ${path} (HTTP ${response.status}).`);
          }
          return response.text();
        },
      },
      {
        name: 'open_page',
        description: 'Show one page of this website in the current tab.',
        inputSchema: pathInput,
        execute: async ({ path }) => {
          const page = findPage(path);
          navigateRef.current(page.path);
          return `Opened ${canonicalUrl(page)}`;
        },
      },
      {
        name: 'get_contact_details',
        description: "How to contact Dean Wu: his email address and his GitHub and LinkedIn profiles.",
        inputSchema: noInput,
        annotations: { readOnlyHint: true },
        execute: async () => JSON.stringify({ name: person.name, email: person.email, profiles: person.profiles }),
      },
    ];

    // Current browsers take an AbortSignal to remove the tools again and return a promise; early ones returned an
    // object with unregister(). A refused tool should never break the page, so errors are ignored.
    const controller = new AbortController();
    const registrations = tools.map((tool) => {
      try {
        const result = modelContext.registerTool(tool, { signal: controller.signal });
        result?.catch?.(() => {});
        return result;
      } catch {
        return null;
      }
    });
    return () => {
      controller.abort();
      registrations.forEach((result) => result?.unregister?.());
    };
  }, []);

  return null;
}
