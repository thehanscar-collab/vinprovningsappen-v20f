import { NextRequest } from 'next/server';
import { createPdf } from '@/lib/simplePdf';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const kind = body?.kind || 'Deltagarmaterial';
    if (!body?.wines?.length) return Response.json({ ok: false, error: 'Vinlista saknas' }, { status: 400 });
    const buffer = createPdf(body, kind);
    const safeKind = String(kind).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return new Response(buffer, {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `attachment; filename="XMPL_${safeKind}_v20f.pdf"`,
      },
    });
  } catch (e: any) {
    return Response.json({ ok: false, error: e?.message || String(e) }, { status: 500 });
  }
}
