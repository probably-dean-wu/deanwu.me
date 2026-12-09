import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { pages, canonicalUrl, markdownPath, readTools, pageList, contactDetails } from '../site';

const tool = (name) => readTools.find((t) => t.name === name);

function findPage(path) {
  const page = pages.find((p) => p.path === path);
  if (!page) throw new Error(`There is no page at ${path}. Call list_pages to see the pages.`);
  return page;
}

// WebMCP (https://webmachinelearning.github.io/webmcp/): tools that an AI agent working in the visitor's browser can
// call, instead of reading the screen. Only browsers with WebMCP turned on have document.modelContext (early
// versions used navigator.modelContext); everywhere else this does nothing. The tools read this site's own pages
// or move between them, nothing else. The reading tools are described in site.js, where the MCP server at /mcp
// gets the same ones.
export default function AgentTools() {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(() => {
    const modelContext = document.modelContext ?? navigator.modelContext;
    if (!modelContext?.registerTool) return;

    const tools = [
      {
        ...tool('list_pages'),
        execute: async () => JSON.stringify(pageList()),
      },
      {
        ...tool('read_page'),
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
        inputSchema: tool('read_page').inputSchema,
        execute: async ({ path }) => {
          const page = findPage(path);
          navigateRef.current(page.path);
          return `Opened ${canonicalUrl(page)}`;
        },
      },
      {
        ...tool('get_contact_details'),
        execute: async () => JSON.stringify(contactDetails()),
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
