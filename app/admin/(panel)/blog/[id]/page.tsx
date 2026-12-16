import type {Metadata} from 'next';
import EditorPage from '@/components/admin/editor-page';

export const metadata: Metadata = {title: 'Edit post'};
export default async function EditPost({params}: {params: Promise<{id: string}>}) {return <EditorPage kind="post" id={(await params).id}/>;}
