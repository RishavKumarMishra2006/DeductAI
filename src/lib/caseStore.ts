// Local "Evidence Locker" — persistent case history (no auth needed)

export interface CaseRecord {
  id: string;              // case number e.g. "#4721"
  createdAt: number;
  mediaType: 'image' | 'audio' | 'video' | 'text' | 'plagiarism';
  fileName: string;
  verdict: string;
  confidence: number;
  reasoning?: string;
  raw?: any;               // full analysis payload
}

const KEY = 'deductai.cases.v1';

export function loadCases(): CaseRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveCase(c: Omit<CaseRecord, 'id' | 'createdAt'>): CaseRecord {
  const cases = loadCases();
  const id = `#${(4720 + cases.length + 1).toString().padStart(4, '0')}`;
  const record: CaseRecord = { ...c, id, createdAt: Date.now() };
  cases.unshift(record);
  // keep last 50
  localStorage.setItem(KEY, JSON.stringify(cases.slice(0, 50)));
  return record;
}

export function clearCases() {
  localStorage.removeItem(KEY);
}

export function timeAgo(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
