// MZAZI API — GET /api/payment/servers
//
// Which of the three payment rails can actually take money right now. The
// deposit page calls this once and hides (rather than offers) any server that is
// not configured, so nobody taps a rail that will refuse them.
//
// No credentials leave this route: `missing` carries environment variable NAMES
// only, which is what an operator needs and a stranger can do nothing with.
import { NextResponse } from 'next/server';
import { serverStatus } from '@/lib/paymentServers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json({ servers: await serverStatus() });
  } catch (e) {
    return NextResponse.json(
      { servers: [], error: 'Could not read the payment server status.' },
      { status: 500 }
    );
  }
}
