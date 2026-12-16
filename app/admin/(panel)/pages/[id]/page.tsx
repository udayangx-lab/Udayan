import type {Metadata} from 'next';
import EditorPage from '@/components/admin/editor-page';

export const metadata: Metadata = {title: 'Edit page'};
export default async function EditPage({params}: {params: Promise<{id: string}>}) {return <EditorPage kind="page" id={(await params).id}/>;}
