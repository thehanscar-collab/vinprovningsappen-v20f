export type WineSourceType = 'systembolaget' | 'external' | 'manual';
export type Confidence = 'hög' | 'medel' | 'låg';

export type FieldSource = {
  field: string;
  label: string;
  value: string;
  source: string;
};

export type Diagnostics = {
  label: string;
  ok: boolean;
  detail?: string;
};

export type ResolvedWine = {
  input: string;
  articleNumber?: string;
  sourceType: WineSourceType;
  dataStatus: string;
  confidence: Confidence;
  productUrl?: string;
  searchUrl?: string;
  sourceLinks: { label: string; url: string }[];
  fields: {
    name?: string;
    vintage?: string;
    producer?: string;
    country?: string;
    region?: string;
    grapes?: string;
    wineType?: string;
    price?: string;
    volume?: string;
    alcohol?: string;
    taste?: string;
    serving?: string;
    foodPairing?: string;
    sugar?: string;
    tasteClocks?: string;
    originInfo?: string;
    producerInfo?: string;
    didYouKnow?: string;
    ageing?: string;
    production?: string;
    imageUrl?: string;
  };
  fieldSources: FieldSource[];
  missingFields: string[];
  diagnostics: Diagnostics[];
  rawHints: string[];
  notes: string[];
};
