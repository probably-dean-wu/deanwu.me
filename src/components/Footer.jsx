import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { person } from '../site';

// Dean's accounts (listed in site.js) and his email address. rel="me" says each account belongs to the person this
// website is about.
const socials = [
  ...person.socials.map(({ name, url }) => [name, url]),
  ['Email', `mailto:${person.email}`],
];

export default function Footer() {
  // The page's HTML is written at build time, so it starts with that year and catches up once the page has loaded.
  const [year, setYear] = useState(__BUILD_YEAR__);
  useEffect(() => setYear(new Date().getFullYear()), []);

  return (
    <footer className="footer">
      <div className="footer-inner">
        <nav aria-label="Dean Wu elsewhere">
          {socials.map(([name, href]) => (
            <a key={name} href={href} target="_blank" rel="noreferrer me">{name}</a>
          ))}
        </nav>
        <div className="footer-end">
          <nav aria-label="About this website">
            <Link to="/contact">Contact</Link>
            <Link to="/terms">Terms and privacy</Link>
          </nav>
          <p>Copyright © {year} deanwu.me</p>
        </div>
      </div>
    </footer>
  );
}
