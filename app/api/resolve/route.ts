import { NextResponse } from 'next/server';
import { resolveExternal, resolveSystembolaget, normalizeArticle } from '@/lib/systembolaget';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const inputs: string[] = Array.isArray(body?.inputs)
      ? body.inputs
      : String(body?.input || '')
          .split(/\n|,/)
          .map((x) => x.trim())
          .filter(Boolean);

    const limited = inputs.slice(0, 12);
    const wines = await Promise.all(
      limited.map(async (input) => {
        const article = normalizeArticle(input);
        if (/^\d{3,}$/.test(article) && article.length === input.replace(/\s/g, '').length) {
          return resolveSystembolaget(input);
        }
        return resolveExternal(input);
      }),
    );

    return NextResponse.json({ ok: true, wines });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error?.message || 'Okänt fel' }, { status: 500 });
  }
}
