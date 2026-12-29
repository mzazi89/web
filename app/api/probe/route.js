// TEMPORARY diagnostic (preview branch only).
// Renders a page tree in-process so the real error message survives; Next hides
// it behind a digest in production responses.
import { renderToStaticMarkup } from 'react-dom/server';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const page = new URL(request.url).searchParams.get('page') || 'home';

  try {
    const mod = page === 'home'
      ? await import('../../page')
      : page === 'api'
        ? await import('../../api/page')
        : await import('../../services/page');

    const element = await mod.default({ searchParams: Promise.resolve({}) });
    const html = renderToStaticMarkup(element);
    return Response.json({ ok: true, page, bytes: html.length });
  } catch (err) {
    return Response.json({
      ok: false,
      page,
      name: err && err.name,
      message: err && err.message,
      digest: err && err.digest,
      stack: String((err && err.stack) || '').split('\n').slice(0, 14).join('\n'),
      cause: err && err.cause ? String(err.cause.message || err.cause) : null,
    });
  }
}
