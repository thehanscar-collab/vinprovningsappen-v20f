import { ExportRequest, wineName, origin } from './exportTypes';

function escPdf(s: string) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[\r\n]+/g, ' ');
}

function wrap(text: string, max = 82) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > max) {
      if (line) lines.push(line);
      line = word;
    } else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

function buildLines(req: ExportRequest, kind: string) {
  const lines: string[] = [];
  const title = req.title || 'Vinprovning';
  lines.push(`${title} — ${kind}`);
  lines.push('Skapad med Vinprovningsappen v2.0F');
  lines.push('');

  if (kind === 'Provningsprotokoll') {
    lines.push('Vin | Utseende | Doft | Smak | Syra | Fyllighet | Balans | Poäng');
    lines.push('');
    req.wines.forEach((w, i) => {
      lines.push(`${i + 1}. ${wineName(w, i)}`);
      lines.push('Utseende: ________________________________________________');
      lines.push('Doft: ____________________________________________________');
      lines.push('Smak: ____________________________________________________');
      lines.push('Syra/Fyllighet/Balans/Poäng: ____________________________');
      lines.push('');
    });
    lines.push('Kvällens favorit: ________________________________________');
    return lines;
  }

  req.wines.forEach((w, i) => {
    const f = w.fields || {};
    lines.push(`Vin ${i + 1}: ${wineName(w, i)}`);
    lines.push(`Producent: ${f.producer || '—'}`);
    lines.push(`Ursprung: ${origin(w) || '—'}`);
    lines.push(`Druvor/råvaror: ${f.grapes || '—'}`);
    lines.push(`Pris/volym/alkohol: ${[f.price, f.volume, f.alcohol].filter(Boolean).join(' · ') || '—'}`);
    if (kind === 'Ledarmanus') {
      lines.push('Berätta:');
      wrap(f.producerInfo || f.originInfo || f.didYouKnow || 'Komplettera med intressant fakta om producent, region eller druva.', 80).forEach(l => lines.push(`  ${l}`));
      lines.push('Provningsfokus:');
      wrap(f.taste || 'Låt deltagarna beskriva doft, smak, syra, fyllighet och balans.', 80).forEach(l => lines.push(`  ${l}`));
      lines.push('Diskussionsfråga: Vad gör detta vin intressant i jämförelse med övriga viner?');
    } else {
      lines.push('Smak:');
      wrap(f.taste || 'Kompletteras.', 80).forEach(l => lines.push(`  ${l}`));
      lines.push('Egna anteckningar: _______________________________________');
      lines.push('__________________________________________________________');
    }
    lines.push('');
  });
  return lines;
}

export function createPdf(req: ExportRequest, kind: string) {
  const allLines = buildLines(req, kind);
  const pages: string[][] = [];
  for (let i = 0; i < allLines.length; i += 42) pages.push(allLines.slice(i, i + 42));

  const objects: string[] = [];
  const add = (s: string) => { objects.push(s); return objects.length; };

  const fontObj = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const pageRefs: number[] = [];

  for (const pageLines of pages) {
    let y = 800;
    const commands = ['BT', '/F1 11 Tf', '50 800 Td'];
    pageLines.forEach((line, idx) => {
      const fontSize = idx === 0 ? 16 : 10.5;
      commands.push(`/F1 ${fontSize} Tf`);
      if (idx === 0) commands.push(`0 0 Td (${escPdf(line)}) Tj`);
      else commands.push(`0 -17 Td (${escPdf(line)}) Tj`);
      y -= 17;
    });
    commands.push('ET');
    const stream = commands.join('\n');
    const contentObj = add(`<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream`);
    const pageObj = add(`<< /Type /Page /Parent PAGES_PLACEHOLDER /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontObj} 0 R >> >> /Contents ${contentObj} 0 R >>`);
    pageRefs.push(pageObj);
  }

  const pagesKids = pageRefs.map(n => `${n} 0 R`).join(' ');
  const pagesObjIndex = objects.length + 1;
  const pagesObj = `<< /Type /Pages /Kids [${pagesKids}] /Count ${pageRefs.length} >>`;
  objects.push(pagesObj);
  const catalogObj = add(`<< /Type /Catalog /Pages ${pagesObjIndex} 0 R >>`);

  const fixedObjects = objects.map(s => s.replace(/PAGES_PLACEHOLDER/g, `${pagesObjIndex} 0 R`));
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  fixedObjects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${fixedObjects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= fixedObjects.length; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${fixedObjects.length + 1} /Root ${catalogObj} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'utf8');
}
