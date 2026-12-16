import {jsonLd} from '@/lib/seo';

/** One structured-data block. Nothing is rendered for null. */
export default function JsonLd({data}: {data: unknown}) {
  if (!data) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: jsonLd(data)}}/>;
}
