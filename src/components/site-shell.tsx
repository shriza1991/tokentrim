import Link from 'next/link';
import { Braces, Menu } from 'lucide-react';
import { ButtonLink, Container } from './ui';

export function Brand() {
  return <Link href="/" className="brand" aria-label="TokenTrim home"><span className="brand-mark"><Braces size={23} strokeWidth={2.3} aria-hidden="true" /></span><span>TokenTrim<span className="brand-period">.</span></span></Link>;
}

const navigation = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#why-tokentrim', label: 'Why TokenTrim' },
  { href: '/sources', label: 'Pricing sources' },
];

export function SiteHeader() {
  return <header className="site-header"><Container className="header-inner"><Brand />
    <nav aria-label="Main navigation" className="desktop-nav">{navigation.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}</nav>
    <ButtonLink href="/analyze" className="header-cta">Analyse my AI spend</ButtonLink>
    <details className="mobile-menu"><summary><Menu size={20} aria-hidden="true" /><span>Menu</span></summary><nav aria-label="Mobile navigation">{navigation.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}<ButtonLink href="/analyze">Analyse my AI spend</ButtonLink></nav></details>
  </Container></header>;
}

export function SiteFooter() {
  return <footer className="site-footer"><Container>
    <div className="footer-top"><div><Brand /><p className="powered-by">Powered by <strong>Meterline</strong></p></div><nav aria-label="Footer navigation"><Link href="/sources">Pricing sources</Link><Link href="/methodology">Model quality methodology</Link><Link href="/#faq">Questions & answers</Link></nav></div>
    <div className="footer-bottom"><p>Clear assumptions. Better decisions.</p><p>Estimates may differ from actual invoices.</p></div>
  </Container></footer>;
}
