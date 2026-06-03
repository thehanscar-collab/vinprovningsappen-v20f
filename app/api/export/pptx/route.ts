import { NextRequest } from 'next/server';
import { createPptx } from '@/lib/simplePptx';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body?.wines?.length) return Response.json({ ok: false, error: 'Vinlista saknas' }, { status: 400 });
    const buffer = createPptx(body);
    return new Response(buffer, {
      headers: {
        'content-type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'content-disposition': 'attachment; filename="XMPL_vinprovning_v20f.pptx"',
      },
    });
  } catch (e: any) {
    return Response.json({ ok: false, error: e?.message || String(e) }, { status: 500 });
  }
}
