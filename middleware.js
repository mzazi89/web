import { clerkMiddleware } from '@clerk/nextjs/server';

// Clerk owns identity on two routes only — the sign-in bridge and logout.
//
// Every other page authenticates with the site's own `token` cookie, so running
// Clerk's middleware there bought nothing and cost a handshake on each request.
// Scoping the matcher to the routes that actually call Clerk's `auth()` keeps
// `auth()`/`currentUser()` working where they are used and removes the overhead
// everywhere else (dashboard navigations included).
export default clerkMiddleware();

export const config = {
  matcher: ['/api/auth/clerk-sync', '/api/auth/logout'],
};
