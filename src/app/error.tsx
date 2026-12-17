'use client';

import Link from 'next/link';

export default function ErrorPage({ reset }: { readonly reset: () => void }) {
  return <main id="main-content" className="utility-main"><div className="container"><p className="eyebrow">SOMETHING INTERRUPTED THE PAGE</p><h1>We could not load this view.</h1><p className="utility-description">No cost estimate has been assumed. Try loading the view again.</p><div className="utility-actions"><button type="button" className="button button-primary" onClick={reset}>Try again</button><Link className="button button-secondary" href="/">Return home</Link></div></div></main>;
}
