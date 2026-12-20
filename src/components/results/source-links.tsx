import type { Source } from '@/lib/pricing/types';

export function SourceLinks({ sources }: { readonly sources: readonly Source[] }) {
  const unique = [...new Map(sources.map(source => [`${source.url}:${source.verifiedOn}`, source])).values()];
  return <ul className="result-sources">{unique.map(source => <li key={`${source.url}:${source.verifiedOn}`}><a href={source.url}>{new URL(source.url).hostname} <span>· checked {source.verifiedOn}</span></a></li>)}</ul>;
}
