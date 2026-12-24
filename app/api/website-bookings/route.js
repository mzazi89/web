import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

// MZAZI TECH — website booking requests (POST from /websites).
//
// Stores a simple booking in `website_bookings` (created on first use) and
// returns a reference plus a pre-filled WhatsApp link. No payment is taken.

export const dynamic = 'force-dynamic';

const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

const WA_NUMBER = '254743177847';

const PACKAGES = {
  starter: { name: 'Starter', price: 25000 },
  business: { name: 'Business', price: 50000 },
  shop: { name: 'Shop', price: 100000 },
  custom: { name: 'Custom', price: 180000 },
};

function normalisePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return null;
  let d = digits;
  if (d.startsWith('0')) d = `254${d.slice(1)}`;
  else if (d.startsWith('7') || d.startsWith('1')) d = `254${d}`;
  return /^254(7\d{8}|1\d{8})$/.test(d) ? d : null;
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));

    const name = String(body.name || '').trim().slice(0, 120);
    const phone = normalisePhone(body.phone);
    const business = String(body.business || '').trim().slice(0, 160);
    const notes = String(body.notes || '').trim().slice(0, 1200);
    const pkgKey = String(body.package || '');
    const pkg = PACKAGES[pkgKey];

    if (name.length < 2) {
      return NextResponse.json({ error: 'Please tell us your name.' }, { status: 400 });
    }
    if (!phone) {
      return NextResponse.json({ error: 'Enter a valid Kenyan WhatsApp number, e.g. 0712 345 678.' }, { status: 400 });
    }
    if (!pkg) {
      return NextResponse.json({ error: 'Please choose a package.' }, { status: 400 });
    }

    await sql`
      CREATE TABLE IF NOT EXISTS website_bookings (
        id SERIAL PRIMARY KEY,
        reference VARCHAR(20),
        name VARCHAR(120) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        business VARCHAR(160),
        package VARCHAR(30) NOT NULL,
        package_name VARCHAR(60) NOT NULL,
        price_from INTEGER NOT NULL,
        notes TEXT,
        status VARCHAR(30) DEFAULT 'new',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const recent = await sql`
      SELECT COUNT(*)::int AS n FROM website_bookings
      WHERE phone = ${phone} AND created_at > NOW() - INTERVAL '1 hour'
    `;
    if ((recent[0]?.n || 0) >= 5) {
      return NextResponse.json(
        { error: 'Too many bookings from this number in the last hour. Please message us on WhatsApp.' },
        { status: 429 }
      );
    }

    const rows = await sql`
      INSERT INTO website_bookings (name, phone, business, package, package_name, price_from, notes)
      VALUES (${name}, ${phone}, ${business || null}, ${pkgKey}, ${pkg.name}, ${pkg.price}, ${notes || null})
      RETURNING id
    `;
    const reference = `WB-${String(rows[0].id).padStart(4, '0')}`;
    await sql`UPDATE website_bookings SET reference = ${reference} WHERE id = ${rows[0].id}`;

    const price = pkgKey === 'custom' ? `from KES ${pkg.price.toLocaleString('en-KE')}` : `KES ${pkg.price.toLocaleString('en-KE')}`;
    const lines = [
      `Hi MZAZI TECH, I have just booked a website (${reference}).`,
      `Package: ${pkg.name} — ${price}`,
      `Name: ${name}`,
    ];
    if (business) lines.push(`Business: ${business}`);
    if (notes) lines.push(`Notes: ${notes}`);
    lines.push('Please confirm the next steps.');
    const whatsapp = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;

    return NextResponse.json({
      ok: true,
      reference,
      package: { key: pkgKey, name: pkg.name, price: pkg.price },
      whatsapp,
    });
  } catch (error) {
    console.error('Website booking error:', error);
    return NextResponse.json(
      { error: 'Could not save your booking right now. Please try again or message us on WhatsApp.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
