// The share image (Open Graph / X / Google) for a post that has no featured image:
// the same generated banner as on the website, rendered to PNG.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ImageResponse} from 'next/og';
import {getPostBySlug} from '@/lib/server/posts';
import {coverSize, coverSvg} from '@/lib/post-cover';
import {isLive} from '@/lib/blog';

let assets: Promise<{bold: Buffer; semi: Buffer; logo: string}> | null = null;
function loadAssets() {
  const fonts = join(process.cwd(), 'node_modules/@fontsource/plus-jakarta-sans/files');
  return assets ??= Promise.all([
    readFile(join(fonts, 'plus-jakarta-sans-latin-800-normal.woff')),
    readFile(join(fonts, 'plus-jakarta-sans-latin-600-normal.woff')),
    readFile(join(process.cwd(), 'public/images/udayan-logo-loader.png')),
  ]).then(([bold, semi, logo]) => ({bold, semi, logo: `data:image/png;base64,${logo.toString('base64')}`}))
    .catch(error => {assets = null; throw error;});
}

export async function GET(_request: Request, {params}: {params: Promise<{file: string}>}) {
  const slug = (await params).file.replace(/\.png$/, '');
  const post = await getPostBySlug('post', slug);
  if (!post || !isLive(post)) return new Response('Not found', {status: 404});
  const {bold, semi, logo} = await loadAssets();
  const art = `data:image/svg+xml;base64,${Buffer.from(coverSvg(post, 'og')).toString('base64')}`;
  const size = post.title.length > 70 ? 54 : post.title.length > 45 ? 62 : 72;

  return new ImageResponse(
    <div style={{width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Jakarta', color: '#fff'}}>
      <img src={art} width={1200} height={630} style={{position: 'absolute', inset: 0}} alt=""/>
      <div style={{position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 720, height: '100%', padding: '56px 0 52px 64px'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
          <img src={logo} width={74} height={74} style={{borderRadius: 16, background: '#fff', padding: 6}} alt=""/>
          <div style={{display: 'flex', flexDirection: 'column'}}>
            <span style={{fontSize: 30, fontWeight: 800, letterSpacing: 3}}>UDAYAN CINEMA</span>
            <span style={{fontSize: 18, fontWeight: 600, color: '#FFC81E', letterSpacing: 2}}>SHEORAPHULI · TARAKESWAR</span>
          </div>
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 22}}>
          {post.category && <span style={{display: 'flex', alignSelf: 'flex-start', padding: '8px 18px', borderRadius: 999, background: '#FFC81E', color: '#2A040C', fontSize: 20, fontWeight: 800, letterSpacing: 1.5}}>{post.category.toUpperCase()}</span>}
          <span style={{fontSize: size, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, textShadow: '0 4px 24px rgba(0,0,0,.45)'}}>{post.title}</span>
        </div>
        <span style={{fontSize: 20, fontWeight: 600, color: 'rgba(255,255,255,.8)'}}>udayancinema.com/blog</span>
      </div>
    </div>,
    {...coverSize, fonts: [{name: 'Jakarta', data: bold, weight: 800, style: 'normal'}, {name: 'Jakarta', data: semi, weight: 600, style: 'normal'}],
      headers: {'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800'}},
  );
}
