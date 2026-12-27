import { clerkMiddleware } from '@clerk/nextjs/server';

// Clerk owns identity, not routing.
//
// Every page keeps the access rules it already had (dashboard, wallet, account,
// admin), so this middleware does not gate anything on its own. Its job is to
// make `auth()` / `currentUser()` available to route handlers and server
// components, which is what the /api/auth/clerk-sync bridge needs.
export default clerkMiddleware();

export const config = {
  matcher: [
    // Everything except Next internals and static assets
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run on API routes
    '/(api|trpc)(.*)',
  ],
};
