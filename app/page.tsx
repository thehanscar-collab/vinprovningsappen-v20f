'use client';

import { useMemo, useState } from 'react';

type Wine = {
  input: string;
  articleNumber?: string;
  sourceType: string;
  dataStatus: string;
  confidence: string;
  productUrl?: string;
  searchUrl?: string;
  sourceLinks: { label: string; url: string }[];
  fields: Record<string, string | undefined>;
  fieldSources: { field: string; label: string; value: string; source: string }[];
  missingFields: string[];
  diagnostics: { label: string; ok: boolean; detail?: string }[];
  rawHints: string[];
  notes: string[];
};

const labels: Record<string, string> = {
  name: 'Namn',
  vintage: 'Årgång',
  producer: 'Producent',
  country: 'Land',
  region: 'Region',
  grapes: 'Druvor/råvaror',
  wineType: 'Typ/stil',
  price: 'Pris',
  volume: 'Volym',
  alcohol: 'Alkohol',
  taste: 'Smak',
  serving: 'Servering/mat',
  sugar: 'Sockerhalt',
  tasteClocks: 'Smakklockor',
  originInfo: 'Ursprung',
  producerInfo: 'Producentinfo',
  didYouKnow: 'Visste du att',
  ageing: 'Lagring',
  production: 'Tillverkning',
  imageUrl: 'Flaskbild',
};

const coreFields = ['producer', 'country', 'region', 'grapes', 'wineType', 'price', 'volume', 'alcohol'];
const tastingFields = ['taste', 'serving', 'sugar', 'tasteClocks'];
const storyFields = ['originInfo', 'producerInfo', 'didYouKnow', 'ageing', 'production', 'imageUrl'];
const editFields = ['name', 'vintage', ...coreFields, ...tastingFields, ...storyFields];

function statusClass(status: string) {
  if (status === 'Komplett') return 'chip ok';
  if (status === 'Delvis komplett') return 'chip warn';
  return 'chip bad';
}

function sourceLabel(wine: Wine) {
  if (wine.sourceType === 'systembolaget') return 'Hittad hos Systembolaget';
  return 'Extern sökning krävs';
}

function nonEmptyFields(wine: Wine, keys: string[]) {
  return keys.filter((k) => wine.fields[k]);
}

export default function Page() {
  const [input, setInput] = useState('793504\n7063101\n7710701\n153301\n759801\nChâteau Musar 2016');
  const [wines, setWines] = useState<Wine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [debug, setDebug] = useState(false);

  const summary = useMemo(() => {
    const total = wines.length;
    const sb = wines.filter((w) => w.sourceType === 'systembolaget').length;
    const external = wines.filter((w) => w.sourceType !== 'systembolaget').length;
    const needs = wines.filter((w) => w.dataStatus !== 'Komplett').length;
    return { total, sb, external, needs };
  }, [wines]);

  async function resolve() {
    setLoading(true);
    setError('');
    setWines([]);
    try {
      const inputs = input.split(/\n|,/).map((x) => x.trim()).filter(Boolean);
      const res = await fetch('/api/resolve', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ inputs }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Kunde inte hämta data');
      setWines(data.wines);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  function updateField(i: number, key: string, value: string) {
    setWines((prev) => prev.map((w, idx) => idx === i ? { ...w, fields: { ...w.fields, [key]: value } } : w));
  }


  function esc(value: string | undefined) {
    return (value || '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[ch] || ch));
  }

  function displayName(w: Wine, index: number) {
    return w.fields.name || w.input || `Vin ${index + 1}`;
  }

  function buildDocument(kind: 'presentation' | 'handout' | 'protocol' | 'leader') {
    const title = 'Vinprovning · export från Vinprovningsappen v2.0E';
    const rows = wines.map((w, i) => {
      const f = w.fields;
      return { i: i + 1, w, f, name: displayName(w, i) };
    });

    const style = `<style>
      body{font-family:Arial,Helvetica,sans-serif;margin:40px;color:#1f1b18;line-height:1.45;background:#fffdf8}
      h1{font-size:30px;margin:0 0 8px;color:#3A0D18} h2{font-size:22px;margin:28px 0 8px;color:#3A0D18} h3{font-size:16px;margin:16px 0 6px;color:#3A0D18}
      .meta{color:#6f655e;margin-bottom:24px}.wine{border-top:2px solid #e8ddcf;padding:22px 0}.small{font-size:12px;color:#6f655e}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 24px}.box{border:1px solid #eadfce;border-radius:12px;padding:14px;margin:14px 0;background:#fff}
      table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #d9cdbd;padding:10px;text-align:left;vertical-align:top}th{background:#f3eadc;color:#3A0D18}.note{min-height:70px;border:1px dashed #cdbfae;margin-top:8px;border-radius:10px}
      @media print{body{margin:20mm}.noPrint{display:none}.wine{break-inside:avoid}}
    </style>`;

    if (kind === 'protocol') {
      return `<!doctype html><html><head><meta charset="utf-8">${style}</head><body><h1>Provningsprotokoll</h1><p class="meta">Skriv ut eller spara som PDF från webbläsaren.</p><table><thead><tr><th>Vin</th><th>Utseende</th><th>Doft</th><th>Smak</th><th>Syra</th><th>Fyllighet</th><th>Balans</th><th>Poäng</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.i}. ${esc(r.name)}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`).join('')}</tbody></table><h2>Kvällens favorit</h2><div class="note"></div></body></html>`;
    }

    if (kind === 'leader') {
      return `<!doctype html><html><head><meta charset="utf-8">${style}</head><body><h1>Ledarmanus</h1><p class="meta">Föreläsarstöd baserat på den kontrollerade vinlistan.</p>${rows.map(r=>`<section class="wine"><h2>Vin ${r.i}: ${esc(r.name)}</h2><div class="grid"><div><b>Producent:</b> ${esc(r.f.producer)}</div><div><b>Ursprung:</b> ${esc([r.f.country,r.f.region].filter(Boolean).join(' · '))}</div><div><b>Druvor/råvaror:</b> ${esc(r.f.grapes)}</div><div><b>Alkohol:</b> ${esc(r.f.alcohol)}</div></div><h3>Berätta</h3><p>${esc(r.f.producerInfo || r.f.originInfo || r.f.didYouKnow || 'Komplettera med producent-, region- eller druvfakta före skarp provning.')}</p><h3>Provningsfokus</h3><p>${esc(r.f.taste || 'Be deltagarna beskriva doft, smak, syra, fyllighet och balans.')}</p><h3>Diskussionsfråga</h3><p>Vad gör detta vin intressant i jämförelse med föregående vin?</p></section>`).join('')}</body></html>`;
    }

    if (kind === 'handout') {
      return `<!doctype html><html><head><meta charset="utf-8">${style}</head><body><h1>Deltagarmaterial</h1><p class="meta">Ljus, skrivvänlig version. Skriv ut eller spara som PDF från webbläsaren.</p>${rows.map(r=>`<section class="wine"><h2>${r.i}. ${esc(r.name)}</h2><div class="grid"><div><b>Producent:</b> ${esc(r.f.producer)}</div><div><b>Ursprung:</b> ${esc([r.f.country,r.f.region].filter(Boolean).join(' · '))}</div><div><b>Druvor/råvaror:</b> ${esc(r.f.grapes)}</div><div><b>Pris/volym:</b> ${esc([r.f.price,r.f.volume].filter(Boolean).join(' · '))}</div><div><b>Alkohol:</b> ${esc(r.f.alcohol)}</div><div><b>Servering:</b> ${esc(r.f.serving)}</div></div><div class="box"><b>Smak:</b><br>${esc(r.f.taste || 'Kompletteras.')}</div><h3>Mina anteckningar</h3><div class="note"></div></section>`).join('')}</body></html>`;
    }

    return `<!doctype html><html><head><meta charset="utf-8">${style}</head><body><h1>${esc(title)}</h1><p class="meta">Detta är ett presentationsunderlag i HTML. PowerPoint-export byggs i nästa steg, men strukturen motsvarar planerad slide-logik.</p><h2>Kvällens viner</h2><table><thead><tr><th>#</th><th>Vin</th><th>Ursprung</th><th>Typ</th><th>Pris</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.i}</td><td>${esc(r.name)}</td><td>${esc([r.f.country,r.f.region].filter(Boolean).join(' · '))}</td><td>${esc(r.f.wineType || r.f.grapes)}</td><td>${esc(r.f.price)}</td></tr>`).join('')}</tbody></table>${rows.map(r=>`<section class="wine"><h2>Slide ${r.i}: ${esc(r.name)}</h2><div class="grid"><div><b>Producent:</b> ${esc(r.f.producer)}</div><div><b>Ursprung:</b> ${esc([r.f.country,r.f.region].filter(Boolean).join(' · '))}</div><div><b>Druvor/råvaror:</b> ${esc(r.f.grapes)}</div><div><b>Alkohol:</b> ${esc(r.f.alcohol)}</div></div><div class="box"><b>Smak och stil:</b><br>${esc(r.f.taste || r.f.serving || 'Kompletteras före export.')}</div><p class="small">Speaker note: ${esc(r.f.didYouKnow || r.f.producerInfo || r.f.originInfo || 'Lägg till intressant fakta om vin, region eller druva.')}</p></section>`).join('')}<h2>Kvällens viner</h2><p>${rows.map(r=>esc(r.name)).join(' · ')}</p><h2>Tack för ikväll</h2></body></html>`;
  }

  function downloadExport(kind: 'presentation' | 'handout' | 'protocol' | 'leader') {
    const names = { presentation: 'presentation-underlag', handout: 'deltagarmaterial', protocol: 'provningsprotokoll', leader: 'ledarmanus' };
    const blob = new Blob([buildDocument(kind)], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `XMPL_${names[kind]}_v20f.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function downloadServerExport(type: 'pptx' | 'handoutPdf' | 'protocolPdf' | 'leaderPdf') {
    const payload = { title: 'Vinprovning', theme: 'Kontrollerad vinlista', wines };
    const endpoint = type === 'pptx' ? '/api/export/pptx' : '/api/export/pdf';
    const kind = type === 'protocolPdf' ? 'Provningsprotokoll' : type === 'leaderPdf' ? 'Ledarmanus' : 'Deltagarmaterial';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(type === 'pptx' ? payload : { ...payload, kind }),
    });
    if (!res.ok) {
      const text = await res.text();
      alert('Export misslyckades: ' + text);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = type === 'pptx' ? 'XMPL_vinprovning_v20f.pptx' : `XMPL_${kind.toLowerCase().replace(/[^a-z0-9åäö]+/gi, '-')}_v20f.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return <main className="wrap">
    <section className="hero">
      <div className="kicker">Vinprovningsappen v2.0F · riktig exportmotor</div>
      <h1>Kontrollvy med riktig PPTX/PDF-export</h1>
      <p className="lead">F-versionen bygger vidare på D7/E och skapar riktiga nedladdningsbara filer: PowerPoint (.pptx) och PDF-filer för deltagare, protokoll och ledarmanus.</p>
      <div className="grid heroGrid">
        <div className="card inputCard">
          <h2>1. Ange viner</h2>
          <div className="field">
            <label>Artikelnummer eller fritt vinnamn</label>
            <textarea value={input} onChange={(e) => setInput(e.target.value)} />
          </div>
          <button className="btn" onClick={resolve} disabled={loading}>{loading ? 'Hämtar och tolkar…' : 'Hämta produktdata'}</button>
          {error && <p className="errorText">{error}</p>}
        </div>
        <div className="card guideCard">
          <h2>2. Skarp vy</h2>
          <ul className="list">
            <li>Förenklade produktkort med endast relevanta vinuppgifter.</li>
            <li>Manuell komplettering under varje vin.</li>
            <li>Teknisk diagnos gömd tills den behövs.</li>
            <li>Riktig PowerPoint/PDF-export kan laddas ner från den kontrollerade vinlistan.</li>
          </ul>
          <label className="toggle">
            <input type="checkbox" checked={debug} onChange={(e) => setDebug(e.target.checked)} />
            <span>Visa teknisk diagnos</span>
          </label>
        </div>
      </div>
    </section>

    {wines.length > 0 && <section className="summary card">
      <div>
        <p className="kicker">Sammanfattning</p>
        <h2>{summary.total} viner kontrollerade</h2>
      </div>
      <div className="chips summaryChips">
        <span className="chip ok">{summary.sb} Systembolaget</span>
        <span className="chip">{summary.external} externa</span>
        <span className="chip warn">{summary.needs} behöver ev. kompletteras</span>
      </div>
    </section>}

    {wines.length > 0 && <section className="card exportCard">
      <div>
        <p className="kicker">Exportpaket v2.0F</p>
        <h2>Ladda ner testmaterial</h2>
        <p className="muted">Skapar riktiga filer via servern: PowerPoint (.pptx) och PDF. HTML-exporten finns kvar som fallback/test.</p>
      </div>
      <div className="exportButtons">
        <button className="linkBtn primary" onClick={() => downloadServerExport('pptx')}>PowerPoint .pptx</button>
        <button className="linkBtn primary" onClick={() => downloadServerExport('handoutPdf')}>Deltagar-PDF</button>
        <button className="linkBtn primary" onClick={() => downloadServerExport('protocolPdf')}>Protokoll-PDF</button>
        <button className="linkBtn primary" onClick={() => downloadServerExport('leaderPdf')}>Ledarmanus-PDF</button>
      </div>
      <details className="fallbackExport">
        <summary>HTML-export som fallback/test</summary>
        <div className="exportButtons">
          <button className="linkBtn" onClick={() => downloadExport('presentation')}>HTML presentationsunderlag</button>
          <button className="linkBtn" onClick={() => downloadExport('handout')}>HTML deltagarmaterial</button>
          <button className="linkBtn" onClick={() => downloadExport('protocol')}>HTML provningsprotokoll</button>
          <button className="linkBtn" onClick={() => downloadExport('leader')}>HTML ledarmanus</button>
        </div>
      </details>
    </section>}

    <section className="results">
      {wines.map((wine, i) => {
        const core = nonEmptyFields(wine, coreFields);
        const tasting = nonEmptyFields(wine, tastingFields);
        const story = nonEmptyFields(wine, storyFields);
        return <article key={i} className="wine">
          <div className="wineHead">
            <div>
              <p className="kicker">Vin {i + 1} · {sourceLabel(wine)}</p>
              <h2 className="wineTitle">{wine.fields.name || wine.input}</h2>
              <div className="chips">
                <span className={statusClass(wine.dataStatus)}>{wine.dataStatus}</span>
                <span className="chip">Confidence: {wine.confidence}</span>
                {wine.articleNumber && <span className="chip">Nr {wine.articleNumber}</span>}
              </div>
            </div>
            <div className="sourceActions">
              {wine.productUrl && <a className="linkBtn" href={wine.productUrl} target="_blank" rel="noreferrer">Öppna Systembolaget</a>}
              {wine.searchUrl && <a className="linkBtn" href={wine.searchUrl} target="_blank" rel="noreferrer">Extern sökning</a>}
            </div>
          </div>

          <div className="wineBody">
            {wine.notes?.length > 0 && <div className="notice">{wine.notes[0]}</div>}

            <div className="sectionTitle"><h3>Produktöversikt</h3></div>
            {core.length > 0 ? <div className="dataGrid compact">
              {core.map((k) => <div className="datum" key={k}><b>{labels[k]}</b><span>{wine.fields[k]}</span></div>)}
            </div> : <div className="empty">Grunddata saknas ännu. Öppna källan eller komplettera manuellt.</div>}

            {tasting.length > 0 && <>
              <div className="sectionTitle"><h3>Smak och servering</h3></div>
              <div className="dataGrid tasting">
                {tasting.map((k) => <div className="datum wide" key={k}><b>{labels[k]}</b><span>{wine.fields[k]}</span></div>)}
              </div>
            </>}

            {story.length > 0 && <details className="detailsBlock">
              <summary>Visa fördjupning och bilddata</summary>
              <div className="dataGrid story">
                {story.map((k) => <div className="datum wide" key={k}><b>{labels[k]}</b><span>{wine.fields[k]}</span></div>)}
              </div>
            </details>}

            <div className="columns cleanColumns">
              <div className="panel">
                <div className="sectionTitle"><h3>Saknas / kontrollera</h3></div>
                {wine.missingFields.length ? <ul className="list">{wine.missingFields.map((m) => <li key={m}>{m}</li>)}</ul> : <p className="muted">Inga centrala fält saknas.</p>}
              </div>
              <div className="panel">
                <div className="sectionTitle"><h3>Källa</h3></div>
                <ul className="list">{wine.sourceLinks.map((l, idx) => <li key={idx}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a></li>)}</ul>
              </div>
            </div>

            <details className="detailsBlock editBlock">
              <summary>Redigera / komplettera uppgifter</summary>
              <p className="muted small">Ändringar här är lokala i prototypen. Nästa exportversion använder dessa fält som kontrollerad vinlista.</p>
              <div className="editGrid">{editFields.map((k) => <input key={k} placeholder={labels[k] || k} value={wine.fields[k] || ''} onChange={(e) => updateField(i, k, e.target.value)} />)}</div>
            </details>

            {debug && <div className="debugArea">
              <div className="columns">
                <div className="panel">
                  <div className="sectionTitle"><h3>Teknisk diagnos</h3></div>
                  <div className="diag">{wine.diagnostics.map((d, idx) => <div key={idx} className={d.ok ? 'yes' : 'no'}>{d.ok ? '✓' : '⚠'} <b>{d.label}</b><br /><span className="small">{d.detail || ''}</span></div>)}</div>
                </div>
                <div className="panel">
                  <div className="sectionTitle"><h3>Fältkällor</h3></div>
                  <table className="sourceTable"><thead><tr><th>Fält</th><th>Källa</th></tr></thead><tbody>{wine.fieldSources.map((s, idx) => <tr key={idx}><td>{s.label}</td><td>{s.source}</td></tr>)}</tbody></table>
                </div>
              </div>
              <div className="panel rawPanel">
                <div className="sectionTitle"><h3>Råtext-hints</h3></div>
                {wine.rawHints.length ? wine.rawHints.map((h, idx) => <div className="hint" key={idx}>{h}</div>) : <p className="muted">Inga råtext-hints hittades.</p>}
              </div>
            </div>}
          </div>
        </article>;
      })}
    </section>
  </main>;
}
