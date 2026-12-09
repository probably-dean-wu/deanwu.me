// Facts about the site and its pages, in one place. The app uses them to set each page's title and description,
// and the build (scripts/prerender.mjs) uses them to write the pages, sitemap.xml and llms.txt.
// Plain data only (no JSX or image imports), so Node scripts can read this file too.

export const siteUrl = 'https://deanwu.me';

export const person = {
  name: 'Dean Wu',
  summary:
    'Computer science student at the University of Toronto who builds things with LLMs, game engines and small autonomous race cars.',
  email: 'thisisdeanwu@gmail.com',
  // The profiles given to agents and in structured data (schema.org sameAs).
  profiles: [
    { name: 'GitHub', url: 'https://github.com/probably-dean-wu' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/dean-wu-86ba0b252/' },
  ],
};

// Every page of the site. When adding a page, add it to `routes` in App.jsx too; the build checks they match.
// `type` is the schema.org type of the page, `section` groups it in llms.txt.
export const pages = [
  {
    path: '/',
    title: 'Dean Wu',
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
    path: '/elevator',
    title: 'Elevator',
    description: 'A 2022 school project: a model elevator controlled by an Arduino, with a video of it running.',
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

// Structured data (schema.org JSON-LD) for a page: who Dean is, the website, and the page itself.
export function structuredData(page) {
  const personId = `${siteUrl}/#person`;
  const websiteId = `${siteUrl}/#website`;
  const url = canonicalUrl(page);
  // A profile or about page is mainly about Dean; the others are written by him.
  const aboutDean = ['ProfilePage', 'AboutPage'].includes(page.type);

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
        sameAs: person.profiles.map((profile) => profile.url),
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: `${siteUrl}/`,
        name: person.name,
        inLanguage: 'en',
        author: { '@id': personId },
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
