import { Link } from 'react-router-dom';
import Page from '../components/Page';
import { person, sourceUrl, mcpServer } from '../site';

const A = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

export default function Terms() {
  return (
    <Page>
      <h1>Terms and privacy</h1>
      <p className="lead">
        This is a personal website. Here is what you can do with it, and what it does with your data: very little.
      </p>

      <h2>Using this website</h2>
      <p>
        You're welcome to read, link to and share anything here. Everything is provided as is, without any
        warranty. I try to keep it accurate, but my study notes in particular may contain mistakes, so check
        anything important against another source. Links to other websites are there for convenience; I don't
        control what they say.
      </p>
      <p>
        The source code of this website is on <A href={sourceUrl}>GitHub</A> under the{' '}
        <A href={`${sourceUrl}/blob/main/LICENSE`}>MIT License</A>.
      </p>

      <h2>Search engines and AI</h2>
      <p>
        Search engines may index this website and show links and short excerpts from it. AI assistants may read it
        to answer a question, as they would a search result. It may not be used to train or fine-tune AI models.
        The same rules are in <a href="/robots.txt">robots.txt</a>, written as{' '}
        <A href="https://contentsignals.org/">Content Signals</A>.
      </p>
      <p>
        AI agents can read every page as Markdown, starting from <a href="/llms.txt">llms.txt</a>, or connect to
        the read-only MCP server at <code>{mcpServer.url}</code>.
      </p>

      <h2 id="privacy">Privacy</h2>
      <p>
        This website has no ads, no analytics and no tracking, and it sets no cookies. Your choice of light or dark
        theme is saved in your browser and never leaves your device.
      </p>
      <p>
        The website is hosted by Hostinger. Like most web hosts, its servers record technical details of each
        visit, such as your IP address, your browser and the page you asked for, to keep the website secure and
        running. I don't use these records to track or identify visitors.
      </p>
      <p>
        If you email me, I use your address and message only to reply to you, and I don't share them.
      </p>

      <h2>Questions</h2>
      <p>
        Email me at <a href={`mailto:${person.email}`}>{person.email}</a>, or see the other ways to{' '}
        <Link to="/contact">get in touch</Link>.
      </p>
      <p className="muted">Last updated 9 December 2026.</p>
    </Page>
  );
}
