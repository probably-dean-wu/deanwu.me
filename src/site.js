// Facts about the site and its pages, in one place. The app uses them to set each page's title and description,
// and the build (scripts/prerender.mjs) uses them to write the pages, sitemap.xml and llms.txt.
// Plain data only (no JSX or image imports), so Node scripts can read this file too.

export const siteUrl = 'https://deanwu.me';
// Where the source code of this website is.
export const sourceUrl = 'https://github.com/probably-dean-wu/deanwu.me';

export const person = {
  name: 'Dean Wu',
  summary:
    'Computer science student at the University of Toronto who builds things with LLMs, game engines and small autonomous race cars.',
  email: 'thisisdeanwu@gmail.com',
  // The work profiles given to agents (llms.txt, the Markdown copies and the agent tools).
  profiles: [
    { name: 'GitHub', url: 'https://github.com/probably-dean-wu' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/dean-wu-86ba0b252/' },
  ],
  // Every account of Dean's: linked in the footer, and named in the structured data (schema.org sameAs) so search
  // engines know they all belong to the same Dean Wu as this website.
  socials: [
    { name: 'Instagram', url: 'https://www.instagram.com/probably_dean_wu/' },
    { name: 'Facebook', url: 'https://www.facebook.com/almighty.dean.wu' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/dean-wu-86ba0b252/' },
    { name: 'X', url: 'https://twitter.com/Dean_Wu1' },
    { name: 'GitHub', url: 'https://github.com/probably-dean-wu' },
  ],
};

// Every page of the site. When adding a page, add it to `routes` in App.jsx too; the build checks they match.
// `type` is the schema.org type of the page, `section` groups it in llms.txt.
export const pages = [
  {
    path: '/',
    // Says who this Dean Wu is, so search results can tell him apart from other people with the same name.
    title: 'Dean Wu – Computer Science Student, University of Toronto',
    description:
      'Dean Wu, computer science student at the University of Toronto. Projects, experience, awards and notes.',
    type: 'ProfilePage',
    section: 'Pages',
  },
  {
    path: '/about',
    title: 'About',
    description: 'About Dean Wu and this website, how to get in touch, and the hardware and software he uses.',
    type: 'AboutPage',
    section: 'Pages',
  },
  {
    path: '/projects',
    title: 'Projects',
    description: 'Games, websites and hardware built by Dean Wu, with links to play them or read the code.',
    type: 'CollectionPage',
    section: 'Pages',
  },
  {
    path: '/experience',
    title: 'Experience',
    description:
      'Where Dean Wu has worked and studied: China Telecom (TeleAI), UTASR, the University of Toronto and school teams.',
    type: 'WebPage',
    section: 'Pages',
  },
  {
    path: '/awards',
    title: 'Awards',
    description: 'Awards Dean Wu has received for game development, computer engineering and academics.',
    type: 'CollectionPage',
    section: 'Pages',
  },
  {
    path: '/resume',
    title: 'Resume',
    description:
      "Dean Wu's resume: education, experience, projects, volunteering, awards and skills, with a PDF to download.",
    type: 'ProfilePage',
    section: 'Pages',
  },
  {
    path: '/notes',
    title: 'Notes',
    description: "Dean Wu's study notes on mathematics and computer science.",
    type: 'CollectionPage',
    section: 'Notes',
  },
  {
    path: '/intro-to-proof',
    title: 'Intro to Proof',
    description: 'Notes on introductory mathematical proof: sets and propositions, and logic.',
    type: 'CollectionPage',
    section: 'Notes',
  },
  {
    path: '/sets-and-propositions',
    title: 'Sets and Propositions',
    description: 'Notes on sets, set operations, the Cartesian product, propositional logic and truth tables.',
    type: 'WebPage',
    section: 'Notes',
  },
  {
    path: '/logic',
    title: 'Logic',
    description: 'Notes on quantifiers, negation, implication, the contrapositive and converse, and logical equivalence.',
    type: 'WebPage',
    section: 'Notes',
  },
  {
    path: '/contact',
    title: 'Contact',
    description: 'How to get in touch with Dean Wu: email, LinkedIn, GitHub and X.',
    type: 'ContactPage',
    section: 'Pages',
  },
  {
    path: '/elevator',
    title: 'Elevator',
    description: 'A 2022 school project: a model elevator controlled by an Arduino, with a video of it running.',
    type: 'WebPage',
    section: 'Optional',
  },
  {
    path: '/terms',
    title: 'Terms and Privacy',
    description: 'The terms for using deanwu.me, how AI may use its content, and what it does with your data (very little).',
    type: 'WebPage',
    section: 'Optional',
  },
];

// What any other address shows. It is served with a 404 status and is not listed anywhere.
export const notFound = {
  title: 'Page not found',
  description: "This page doesn't exist or has moved.",
};

export const pageFor = (pathname) => pages.find((page) => page.path === pathname) ?? notFound;

// The full title shown in the browser tab.
export const fullTitle = (page) => (page.path === '/' ? page.title : `${page.title} – ${person.name}`);

// The page's own address, and its Markdown copy: /about.md, and /index.html.md for the home page
// (the naming that https://llmstxt.org suggests).
export const canonicalUrl = (page) => siteUrl + page.path;
export const markdownPath = (page) => (page.path === '/' ? '/index.html.md' : `${page.path}.md`);

// --- For AI agents -----------------------------------------------------------------------------------------------

// The MCP server at /mcp (public/mcp.php), which lets an AI agent read this site. Its card, at
// /.well-known/mcp/server-card.json, is written by the build from these details. Raise the version when the tools
// change. `name` is in reverse-DNS form, as server cards require.
export const mcpServer = {
  name: 'me.deanwu/site',
  title: "Dean Wu's website",
  version: '1.0.0',
  description: "Read Dean Wu's personal website as Markdown: his pages, notes and contact details.",
  instructions: `Reads ${siteUrl}, the personal website of ${person.name}. Call list_pages to see the pages, then read_page for the full text of one as Markdown. get_contact_details says how to reach him.`,
  url: `${siteUrl}/mcp`,
  cardUrl: `${siteUrl}/.well-known/mcp/server-card.json`,
  // Every MCP version the server answers: 2026-07-28 without a handshake, the older ones after `initialize`.
  protocolVersions: ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26'],
  // What it offers (MCP capabilities): tools only, and the list never changes while the site is live.
  capabilities: { tools: { listChanged: false } },
};

// The tools that read this site, offered to agents in two places: in the visitor's browser (WebMCP,
// components/AgentTools.jsx) and by the MCP server (public/mcp.php). Plain JSON Schema, so the build can hand them
// to PHP as they are.
const pathInput = {
  type: 'object',
  properties: {
    path: { type: 'string', enum: pages.map((page) => page.path), description: 'Path of the page, such as /about.' },
  },
  required: ['path'],
};
export const readTools = [
  {
    name: 'list_pages',
    description: `List the pages of ${person.name}'s personal website, with each page's path, title, description and address.`,
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'read_page',
    description: 'Get the full text of one page of this website as Markdown.',
    inputSchema: pathInput,
    annotations: { readOnlyHint: true },
  },
  {
    name: 'get_contact_details',
    description: `How to contact ${person.name}: his email address, his GitHub and LinkedIn profiles, and the contact page.`,
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
  },
];

// What list_pages and get_contact_details answer, the same in the browser and from the MCP server.
export const pageList = () =>
  pages.map((page) => ({ path: page.path, title: fullTitle(page), description: page.description, url: canonicalUrl(page) }));
export const contactDetails = () => ({
  name: person.name,
  email: person.email,
  profiles: person.profiles,
  contactPage: `${siteUrl}/contact`,
});

// Structured data (schema.org JSON-LD) for a page: who Dean is, the website and its publisher, and the page itself.
// The publisher is an Organization because tools that check websites for AI agents expect one. It is named
// deanwu.me, as in the footer's copyright line, not Dean Wu, so search engines don't mistake Dean for a company.
export function structuredData(page) {
  const personId = `${siteUrl}/#person`;
  const organizationId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;
  const url = canonicalUrl(page);
  // A profile, about or contact page is mainly about Dean; the others are written by him.
  const aboutDean = ['ProfilePage', 'AboutPage', 'ContactPage'].includes(page.type);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': personId,
        name: person.name,
        url: `${siteUrl}/`,
        email: `mailto:${person.email}`,
        description: person.summary,
        affiliation: { '@type': 'CollegeOrUniversity', name: 'University of Toronto', url: 'https://www.utoronto.ca/' },
        sameAs: person.socials.map((profile) => profile.url),
      },
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: new URL(siteUrl).hostname,
        url: `${siteUrl}/`,
        description: `The personal website of ${person.name}, with his projects, experience, awards, resume and study notes.`,
        logo: { '@type': 'ImageObject', url: `${siteUrl}/logo512.png`, width: 512, height: 512 },
        email: `mailto:${person.email}`,
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'general enquiries',
          email: person.email,
          url: `${siteUrl}/contact`,
          availableLanguage: 'en',
        },
        founder: { '@id': personId },
        sameAs: [sourceUrl],
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: `${siteUrl}/`,
        name: person.name,
        inLanguage: 'en',
        author: { '@id': personId },
        publisher: { '@id': organizationId },
      },
      {
        '@type': page.type,
        '@id': url,
        url,
        name: fullTitle(page),
        description: page.description,
        inLanguage: 'en',
        isPartOf: { '@id': websiteId },
        ...(aboutDean ? { mainEntity: { '@id': personId } } : { author: { '@id': personId } }),
      },
    ],
  };
}
