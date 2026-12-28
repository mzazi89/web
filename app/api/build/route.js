// MZAZI API — GET /api/build
//
// Returns the commit this deployment was built from. The client compares it with
// the build baked into the document it is running; a mismatch means the tab is
// alive on an older build and should reload. Installed PWAs and bfcache restores
// can sit on a build for days otherwise, and the router then asks the server to
// render with a route tree that no longer matches — which surfaces as a server
// component error on every page.
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const sha =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ||
    '';
  return NextResponse.json(
    { sha },
    { headers: { 'Cache-Control': 'no-store, max-age=0, must-revalidate' } }
  );
}
