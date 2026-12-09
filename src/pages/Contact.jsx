import { Link } from 'react-router-dom';
import Page from '../components/Page';
import { person } from '../site';

const A = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

export default function Contact() {
  return (
    <Page>
      <h1>Contact</h1>
      <p className="lead">
        Email is the best way to reach me, whether it's about a project, an opportunity or just to say hello.
      </p>

      <dl className="specs">
        <dt>Email</dt>
        <dd><a href={`mailto:${person.email}`}>{person.email}</a></dd>
        <dt>LinkedIn</dt>
        <dd><A href="https://www.linkedin.com/in/dean-wu-86ba0b252/">dean-wu-86ba0b252</A></dd>
        <dt>GitHub</dt>
        <dd><A href="https://github.com/probably-dean-wu">probably-dean-wu</A></dd>
        <dt>X</dt>
        <dd><A href="https://twitter.com/Dean_Wu1">@Dean_Wu1</A></dd>
      </dl>

      <p>
        For my education and work, see my <Link to="/resume">resume</Link>. What I do with the details you send me
        is explained on the <Link to="/terms">terms and privacy</Link> page.
      </p>
    </Page>
  );
}
