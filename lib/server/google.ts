import {resolveTxt} from 'node:dns/promises';
import {siteUrl} from '@/lib/seo';

// Search Console can verify a site with the meta tag saved under Site & Google, or with a DNS TXT record on the domain
// (a "Domain property"). Both count; the DNS answer is kept for an hour.
let dns: {at: number; found: boolean} | null = null;

async function dnsVerified() {
  if (dns && Date.now() - dns.at < 60 * 60 * 1000) return dns.found;
  const host = new URL(siteUrl).hostname.replace(/^www\./, '');
  const found = await resolveTxt(host).then(records => records.some(parts => parts.join('').startsWith('google-site-verification=')), () => false);
  dns = {at: Date.now(), found};
  return found;
}

/** How Search Console is verified: 'tag', 'dns', or null when neither is found. */
export async function searchConsoleStatus(savedTag: string): Promise<'tag' | 'dns' | null> {
  if (savedTag) return 'tag';
  return await dnsVerified() ? 'dns' : null;
}
