import { SiteFooter, SiteHeader } from '@/components/site-shell';
import { ButtonLink, Container } from '@/components/ui';

export default function NotFound() {
  return <><SiteHeader /><main id="main-content" className="utility-main"><Container><p className="eyebrow">404 · NOTHING HERE YET</p><h1>This page is not available.</h1><p className="utility-description">Public reports and report storage are future milestones. This prototype does not create shareable reports yet.</p><div className="utility-actions"><ButtonLink href="/">Back to TokenTrim</ButtonLink><ButtonLink href="/#example" variant="secondary">Explore the sample</ButtonLink></div></Container></main><SiteFooter /></>;
}
