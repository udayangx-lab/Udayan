import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowLeft, ExternalLink} from 'lucide-react';
import {requireAdmin} from '@/lib/server/auth';
import {analyzeBuiltin, builtinPages} from '@/lib/server/builtin-analysis';
import {readSeo} from '@/lib/server/seo';
import Notice from '@/components/admin/notice';
import BuiltinSeoForm from '@/components/admin/editor/builtin-seo-form';
import {SubmitButton} from '@/components/admin/controls';
import {resetBuiltinSeo, saveBuiltinSeo} from '@/app/admin/seo-actions';
import {builtinPath, builtinSeoDefaults, type BuiltinPage} from '@/lib/seo';

export const metadata: Metadata = {title: 'Page SEO'};

export default async function BuiltinPageSeo({params, searchParams}: {params: Promise<{page: string}>; searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin('content');
  const page = (await params).page as BuiltinPage;
  if (!builtinPages.includes(page)) notFound();
  const [{settings, sample, others}, seo] = await Promise.all([analyzeBuiltin(page, true), readSeo()]);
  const {resolvedTitle: _title, heading, ...values} = settings;
  return <>
    <header className="admin-header"><div><Link href="/admin/pages" className="admin-link"><ArrowLeft size={15}/>All pages</Link><span className="admin-eyebrow">PAGE SEO</span><h1>{page === 'home' ? 'Home page' : heading}</h1>
      <p className="admin-subtitle">How {builtinPath(page)} appears in Google, and how well it is optimised.</p></div>
      <div className="admin-actions"><a className="admin-button" href={builtinPath(page)} target="_blank" rel="noreferrer"><ExternalLink size={16}/>View page</a>
        {seo.pages[page] && <form action={resetBuiltinSeo}><input type="hidden" name="page" value={page}/><SubmitButton className="admin-button" pending="Resetting…" confirm="Go back to the recommended title, description and keyword?">Use recommended</SubmitButton></form>}</div></header>
    <Notice searchParams={searchParams}/>
    <BuiltinSeoForm page={page} path={builtinPath(page)} heading={page === 'home' ? 'Udayan Cinema' : heading} settings={values} defaults={builtinSeoDefaults[page]}
      sample={sample} used={others} separator={seo.separator} defaultImage={seo.defaultImage} action={saveBuiltinSeo}/>
  </>;
}
