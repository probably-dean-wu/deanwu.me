import { useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Page from './components/Page';
import AgentTools from './components/AgentTools';
import Home from './pages/Home';
import About from './pages/About';
import Projects from './pages/Projects';
import Elevator from './pages/Elevator';
import Experience from './pages/Experience';
import Awards from './pages/Awards';
import Resume from './pages/Resume';
import Contact from './pages/Contact';
import Terms from './pages/Terms';
import Notes from './pages/notes/Notes';
import IntroToProof from './pages/notes/IntroToProof';
import SetsAndPropositions from './pages/notes/SetsAndPropositions';
import Logic from './pages/notes/Logic';
import { pageFor } from './site';
import { applyHead } from './head';

// Which page each address shows. Titles and descriptions of the pages are in site.js; the build stops with an error
// if an address here is missing there, or the other way round.
export const routes = {
  '/': Home,
  '/about': About,
  '/projects': Projects,
  '/elevator': Elevator,
  '/experience': Experience,
  '/awards': Awards,
  '/resume': Resume,
  '/notes': Notes,
  '/intro-to-proof': IntroToProof,
  '/sets-and-propositions': SetsAndPropositions,
  '/logic': Logic,
  '/contact': Contact,
  '/terms': Terms,
};

// The router is added around this by index.jsx in the browser, and by entry-server.jsx when the build writes the pages.
export default function App() {
  const { pathname } = useLocation();
  useEffect(() => applyHead(pageFor(pathname)), [pathname]);

  return (
    <>
      <Navbar />
      <Routes>
        {Object.entries(routes).map(([path, Page]) => (
          <Route key={path} path={path} element={<Page />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
      <AgentTools />
    </>
  );
}

function NotFound() {
  return (
    <Page>
      <h1>Page not found</h1>
      <p className="lead">This page doesn't exist or has moved.</p>
      <Link to="/">Go to the home page →</Link>
    </Page>
  );
}
