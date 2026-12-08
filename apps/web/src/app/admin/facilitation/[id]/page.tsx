import { redirect } from 'next/navigation';
export default function R({ params }: { params: { id: string } }) { redirect(`/partners/requests/${params.id}`); }
