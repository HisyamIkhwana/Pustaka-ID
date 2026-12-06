import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth.js';
import AdminShell from '@/components/AdminShell.jsx';

export default async function AdminLayout({ children }) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') redirect('/login');
  return <AdminShell user={session}>{children}</AdminShell>;
}
