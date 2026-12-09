// The main area of a page. Titles and descriptions are in site.js.
export default function Page({ wide, children }) {
  return <main className={wide ? 'page wide' : 'page'}>{children}</main>;
}
