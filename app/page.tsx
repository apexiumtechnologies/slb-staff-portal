import { redirect } from 'next/navigation';
import { currentRole } from '../lib/auth';

export default async function Home() {
  redirect((await currentRole()) ? '/dashboard' : '/login');
}
