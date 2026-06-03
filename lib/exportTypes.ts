export type ExportWine = {
  input?: string;
  articleNumber?: string;
  sourceType?: string;
  dataStatus?: string;
  confidence?: string;
  productUrl?: string;
  searchUrl?: string;
  fields: Record<string, string | undefined>;
};

export type ExportRequest = {
  title?: string;
  theme?: string;
  wines: ExportWine[];
};

export function wineName(w: ExportWine, i: number) {
  return w.fields?.name || w.input || `Vin ${i + 1}`;
}

export function origin(w: ExportWine) {
  return [w.fields?.country, w.fields?.region].filter(Boolean).join(' · ');
}
