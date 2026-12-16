import type {Metadata} from 'next';
import EditorPage from '@/components/admin/editor-page';

export const metadata: Metadata = {title: 'New post'};
export default function NewPost() {return <EditorPage kind="post"/>;}
