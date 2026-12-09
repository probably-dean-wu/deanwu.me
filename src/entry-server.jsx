import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App, { routes } from './App';

// Used only by the build (scripts/prerender.mjs): the HTML of the app at one address.
export const render = (url) =>
  renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>
  );

export * from './site';
export { headHtml } from './head';
export const routePaths = Object.keys(routes);
