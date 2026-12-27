import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { auth, clerkClient } from '@clerk/nextjs/server';

export const dynamic = 'force-dynamic';

// Signs the user out of the site AND out of Clerk.
//
// Clearing only the site cookie would leave the Clerk session alive, and the
// next visit to /login would quietly sign the same person back in.
export async function POST() {
  try {
    try {
      const { sessionId } = await auth();
      if (sessionId) {
        const client = await clerkClient();
        await client.sessions.revokeSession(sessionId);
      }
    } catch (e) {
      // A Clerk outage must not stop the local cookie from being cleared.
      console.warn('[logout] Clerk session revoke skipped:', e?.message || e);
    }

    const cookieStore = await cookies();
    cookieStore.set('token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    });
    return NextResponse.json({ message: 'Logged out successfully' });
  } catch (error) {
    return NextResponse.json({ error: 'Logout failed' }, { status: 500 });
  }
}
