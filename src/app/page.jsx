import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth.js';

export default async function Home() {
  const session = await getSession();
  if (!session) redirect('/login');
  redirect(session.role === 'ADMIN' ? '/dashboard' : '/my-loans');
}
