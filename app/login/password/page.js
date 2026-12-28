import { redirect } from 'next/navigation';

// /login/password used to be the manual form; it is now the default at /login.
export default function LegacyPasswordLogin() {
  redirect('/login');
}
