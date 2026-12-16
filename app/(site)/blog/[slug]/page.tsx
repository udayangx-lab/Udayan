import type {Metadata} from 'next';
import PostView from '@/components/blog/post-view';
import {postMetadata, visiblePost} from '@/lib/server/post-seo';
import {missing} from '@/lib/server/not-found';

type Props = {params: Promise<{slug: string}>};
const slugOf = async (params: Props['params']) => {const {slug} = await params; try {return decodeURIComponent(slug);} catch {return slug;}};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const found = await visiblePost('post', await slugOf(params));
  return found ? postMetadata(found.post, found.preview) : {title: 'Page not found', robots: {index: false}};
}

export default async function BlogPost({params}: Props) {
  const slug = await slugOf(params);
  const found = await visiblePost('post', slug);
  if (!found) return missing(`/blog/${slug}`);
  return <PostView post={found.post} preview={found.preview}/>;
}
