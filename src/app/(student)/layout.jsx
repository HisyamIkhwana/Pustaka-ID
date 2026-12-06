import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth.js';
import StudentShell from '@/components/StudentShell.jsx';

export default async function StudentLayout({ children }) {
  const session = await getSession();
  if (!session || session.role !== 'STUDENT') redirect('/login');
  return <StudentShell user={session}>{children}</StudentShell>;
}
