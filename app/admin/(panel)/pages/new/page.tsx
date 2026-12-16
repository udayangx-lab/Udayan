import type {Metadata} from 'next';
import EditorPage from '@/components/admin/editor-page';

export const metadata: Metadata = {title: 'New page'};
export default function NewPage() {return <EditorPage kind="page"/>;}
