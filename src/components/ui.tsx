import Link from 'next/link';
import type { ComponentProps, HTMLAttributes, ReactNode } from 'react';

export function Container({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`container ${className}`} {...props} />;
}

export function Surface({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`surface ${className}`} {...props} />;
}

export function ButtonLink({ variant = 'primary', className = '', ...props }: ComponentProps<typeof Link> & { readonly variant?: 'primary' | 'secondary' }) {
  return <Link className={`button button-${variant} ${className}`} {...props} />;
}

export function SectionHeading({ eyebrow, title, children, id }: { readonly eyebrow: string; readonly title: string; readonly children?: ReactNode; readonly id: string }) {
  return <div className="section-heading"><p className="eyebrow">{eyebrow}</p><h2 id={id}>{title}</h2>{children && <p className="section-description">{children}</p>}</div>;
}
