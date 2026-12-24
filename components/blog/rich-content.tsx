import type {CSSProperties, ReactNode} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {docHeadings, safeHref, safeImage, youtubeId, type DocNode} from '@/lib/blog';
import {siteUrl} from '@/lib/seo';

/** Renders stored editor JSON as HTML elements. Only whitelisted nodes render; everything else is skipped. */
export default function RichContent({doc, nofollowAll = false}: {doc: DocNode; nofollowAll?: boolean}) {
  const ids = docHeadings(doc).map(heading => heading.id);
  let headingIndex = 0;
  const host = new URL(siteUrl).host;

  const marks = (node: DocNode, key: string): ReactNode => {
    let out: ReactNode = node.text;
    for (const mark of node.marks || []) {
      if (mark.type === 'bold') out = <strong key={key}>{out}</strong>;
      else if (mark.type === 'italic') out = <em key={key}>{out}</em>;
      else if (mark.type === 'underline') out = <u key={key}>{out}</u>;
      else if (mark.type === 'strike') out = <s key={key}>{out}</s>;
      else if (mark.type === 'code') out = <code key={key}>{out}</code>;
      else if (mark.type === 'link') {
        const href = safeHref(mark.attrs?.href);
        if (!href) continue;
        const external = /^https?:\/\//.test(href) && !href.includes('//' + host) && !href.includes('//www.' + host);
        const rel = new Set(String(mark.attrs?.rel || '').split(' ').filter(Boolean));
        if (external && (nofollowAll)) rel.add('nofollow');
        if (mark.attrs?.target === '_blank') rel.add('noopener');
        out = <a key={key} href={href} target={mark.attrs?.target === '_blank' ? '_blank' : undefined} rel={rel.size ? [...rel].join(' ') : undefined}>{out}</a>;
      }
    }
    return out;
  };
  const style = (node: DocNode): CSSProperties | undefined => node.attrs?.textAlign && node.attrs.textAlign !== 'left' ? {textAlign: node.attrs.textAlign as CSSProperties['textAlign']} : undefined;
  const children = (node: DocNode, key: string) => (node.content || []).map((child, index) => render(child, `${key}.${index}`));

  function render(node: DocNode, key: string): ReactNode {
    switch (node.type) {
      case 'text': return marks(node, key);
      case 'paragraph': {
        // A line of its own that is nothing but a link is meant to be pressed, so it is drawn as a button.
        const parts = (node.content || []).filter(part => part.type !== 'text' || part.text?.trim()), link = parts.length === 1 ? parts[0].marks?.find(mark => mark.type === 'link') : undefined;
        if (link && /^d\.\d+$/.test(key)) return render({type: 'cta', attrs: {href: link.attrs?.href, label: parts[0].text?.trim()}}, key);
        return node.content?.length ? <p key={key} style={style(node)}>{children(node, key)}</p> : null;
      }
      case 'heading': {
        const level = Math.min(4, Math.max(2, Number(node.attrs?.level) || 2));
        const hasText = (node.content || []).some(child => child.text?.trim());
        const id = hasText ? ids[headingIndex++] : undefined;
        const Tag = `h${level}` as 'h2' | 'h3' | 'h4';
        return <Tag key={key} id={id} style={style(node)}>{children(node, key)}</Tag>;
      }
      case 'bulletList': return <ul key={key}>{children(node, key)}</ul>;
      case 'orderedList': return <ol key={key} start={Number(node.attrs?.start) > 1 ? Number(node.attrs?.start) : undefined}>{children(node, key)}</ol>;
      case 'listItem': return <li key={key}>{children(node, key)}</li>;
      case 'blockquote': return <blockquote key={key}>{children(node, key)}</blockquote>;
      case 'horizontalRule': return <hr key={key}/>;
      case 'hardBreak': return <br key={key}/>;
      case 'codeBlock': return <pre key={key}><code>{children(node, key)}</code></pre>;
      case 'image': {
        const src = safeImage(node.attrs?.src);
        if (!src) return null;
        const alt = String(node.attrs?.alt || '');
        const caption = String(node.attrs?.title || '');
        const width = Number(node.attrs?.width) || undefined, height = Number(node.attrs?.height) || undefined;
        return <figure key={key}><img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async"/>{caption && <figcaption>{caption}</figcaption>}</figure>;
      }
      case 'youtube': {
        const id = youtubeId(node.attrs?.src);
        if (!id) return null;
        return <div key={key} className="rich-video"><iframe src={`https://www.youtube-nocookie.com/embed/${id}`} title="YouTube video" loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div>;
      }
      case 'table': return <div key={key} className="rich-table"><table><tbody>{children(node, key)}</tbody></table></div>;
      case 'tableRow': return <tr key={key}>{children(node, key)}</tr>;
      case 'tableHeader': return <th key={key} colSpan={Number(node.attrs?.colspan) > 1 ? Number(node.attrs?.colspan) : undefined} rowSpan={Number(node.attrs?.rowspan) > 1 ? Number(node.attrs?.rowspan) : undefined}>{children(node, key)}</th>;
      case 'tableCell': return <td key={key} colSpan={Number(node.attrs?.colspan) > 1 ? Number(node.attrs?.colspan) : undefined} rowSpan={Number(node.attrs?.rowspan) > 1 ? Number(node.attrs?.rowspan) : undefined}>{children(node, key)}</td>;
      case 'cta': {
        const href = safeHref(node.attrs?.href);
        if (!href) return null;
        const external = /^https?:\/\//.test(href);
        return <p key={key} className="rich-cta"><a className="button red" href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener' : undefined}>{String(node.attrs?.label || 'Book tickets')}<ArrowUpRight size={18}/></a></p>;
      }
      case 'doc': return children(node, key);
      default: return null;
    }
  }
  return <>{render(doc, 'd')}</>;
}
