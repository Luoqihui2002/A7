export interface Entity {
  id: string;
  text: string;
  type: 'PER' | 'ORG' | 'LOC' | 'MISC';
  start: number;
  end: number;
}

export interface BIOEntry {
  word: string;
  tag: string;
}

export interface Relation {
  id: string;
  source: string;
  target: string;
  relation: string;
  sourceType: string;
  targetType: string;
  method: 'keyword' | 'heuristic';
  confidence: number;
}

export interface ExtractionResult {
  entities: Entity[];
  bio: BIOEntry[];
  relations: Relation[];
}

export const ENTITY_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  PER: { bg: '#dbeafe', border: '#3b82f6', text: '#1e40af' },
  ORG: { bg: '#dcfce7', border: '#22c55e', text: '#166534' },
  LOC: { bg: '#fef3c7', border: '#f59e0b', text: '#92400e' },
  MISC: { bg: '#f3e8ff', border: '#a855f7', text: '#6b21a8' },
};

export const ENTITY_LABELS: Record<string, string> = {
  PER: '人物',
  ORG: '组织',
  LOC: '地点',
  MISC: '其他',
};
