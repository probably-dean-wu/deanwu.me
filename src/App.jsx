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
import Notes from './pages/notes/Notes';
import IntroToProof from './pages/notes/IntroToProof';
import SetsAndPropositions from './pages/notes/SetsAndPropositions';
import Logic from './pages/notes/Logic';
import { pageFor } from './site';
import { applyHead } from './head';

// The router is added around this by index.jsx in the browser, and by entry-server.jsx when the build writes the pages.
// Titles and descriptions of the pages are in site.js.
export default function App() {
  const { pathname } = useLocation();
  useEffect(() => applyHead(pageFor(pathname)), [pathname]);

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/elevator" element={<Elevator />} />
        <Route path="/experience" element={<Experience />} />
        <Route path="/awards" element={<Awards />} />
        <Route path="/resume" element={<Resume />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/intro-to-proof" element={<IntroToProof />} />
        <Route path="/sets-and-propositions" element={<SetsAndPropositions />} />
        <Route path="/logic" element={<Logic />} />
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
