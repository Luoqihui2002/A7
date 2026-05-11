import type { Entity, BIOEntry, Relation, ExtractionResult } from '@/types/ie';

// Named entity patterns for demonstration
const PER_PATTERNS = [
  'Steve Jobs', 'Bill Gates', 'Elon Musk', 'Tim Cook', 'Jeff Bezos', 'Mark Zuckerberg',
  'Satya Nadella', 'Sundar Pichai', 'Sam Altman', 'Jensen Huang', '黄仁勋',
  '马云', '马化腾', '李彦宏', '雷军', '任正非', '刘强东', '张一鸣', '张勇',
  'Mary Barra', 'Lisa Su', 'Ginni Rometty',
];

const ORG_PATTERNS = [
  'Apple', 'Microsoft', 'Google', 'Amazon', 'Meta', 'Tesla', 'OpenAI', 'NVIDIA',
  'IBM', 'Intel', 'AMD', 'Oracle', 'Salesforce', 'Netflix', 'Adobe', 'SpaceX',
  '阿里巴巴', '腾讯', '百度', '华为', '小米', '字节跳动', '京东', '美团',
  'University of California', 'Stanford University', 'MIT', 'Harvard University',
];

const LOC_PATTERNS = [
  'California', 'New York', 'Texas', 'Florida', 'Washington', 'London', 'Paris', 'Tokyo',
  '北京', '上海', '深圳', '杭州', '广州', '成都', '南京', '中国', '美国', '英国', '日本', '南非',
  'Los Angeles', 'San Francisco', 'Seattle', 'Boston', 'Austin', 'Silicon Valley', 'Cupertino',
];

const MISC_PATTERNS = [
  'iPhone', 'iPad', 'MacBook', 'Windows', 'Android', 'ChatGPT', 'GPT-4',
  '人工智能', '机器学习', '深度学习', '大数据', '云计算', '区块链',
];

// --- Sentence splitting ---
function splitSentences(text: string): { sentences: string[]; offsets: { start: number; end: number }[] } {
  const sentences: string[] = [];
  const offsets: { start: number; end: number }[] = [];
  let start = 0;
  const re = /[。！？.!?\n]+/;
  let match: RegExpExecArray | null;

  const globalRe = new RegExp(re.source, 'g');
  while ((match = globalRe.exec(text)) !== null) {
    const end = match.index + match[0].length;
    const sentence = text.slice(start, end).trim();
    if (sentence.length > 0) {
      sentences.push(sentence);
      offsets.push({ start, end });
    }
    start = end;
  }
  const remaining = text.slice(start).trim();
  if (remaining.length > 0) {
    sentences.push(remaining);
    offsets.push({ start, end: text.length });
  }

  return { sentences, offsets };
}

// --- Fallback NER for English ---
function fallbackEnglishNER(text: string, existing: Entity[]): Entity[] {
  const entities: Entity[] = [];
  const existingSpans = new Set<string>();
  for (const e of existing) {
    existingSpans.add(`${e.start}-${e.end}`);
  }

  let id = existing.length;

  // Detect organizations by suffix/keyword
  const orgPattern = /\b([A-Z][a-zA-Z]*(?:\s+(?:Inc\.?|Corp\.?|Ltd\.?|University|Company|AI|Labs|Technologies|Group|Institute)))\b/g;
  let match: RegExpExecArray | null;
  while ((match = orgPattern.exec(text)) !== null) {
    const key = `${match.index}-${match.index + match[0].length}`;
    if (!existingSpans.has(key)) {
      entities.push({ id: `e${id++}`, text: match[0], type: 'ORG', start: match.index, end: match.index + match[0].length });
      existingSpans.add(key);
    }
  }

  // Detect locations from a small built-in list (case-insensitive)
  const locList = [
    'China', 'United States', 'South Africa', 'Cupertino', 'Austin', 'Texas',
    'California', 'Beijing', 'Shanghai', 'Shenzhen', 'Hangzhou', 'San Francisco',
    'New York', 'London', 'Paris', 'Tokyo', 'Seattle', 'Boston', 'Silicon Valley',
  ];
  for (const loc of locList) {
    const re = new RegExp(loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const key = `${m.index}-${m.index + m[0].length}`;
      if (!existingSpans.has(key)) {
        entities.push({ id: `e${id++}`, text: m[0], type: 'LOC', start: m.index, end: m.index + m[0].length });
        existingSpans.add(key);
      }
    }
  }

  // Detect persons as two consecutive title-case words (but not after sentence-start single word)
  const personPattern = /\b([A-Z][a-z]+)\s+([A-Z][a-z]+)\b/g;
  while ((match = personPattern.exec(text)) !== null) {
    const key = `${match.index}-${match.index + match[0].length}`;
    if (!existingSpans.has(key)) {
      // Avoid matching common non-person title-case pairs
      const word = match[0];
      if (!/^(Silicon Valley|San Francisco|Los Angeles|New York|United States|South Africa)$/.test(word)) {
        entities.push({ id: `e${id++}`, text: word, type: 'PER', start: match.index, end: match.index + word.length });
        existingSpans.add(key);
      }
    }
  }

  return entities;
}

// --- Fallback NER for Chinese ---
function fallbackChineseNER(text: string, existing: Entity[]): Entity[] {
  const entities: Entity[] = [];
  const existingSpans = new Set<string>();
  for (const e of existing) {
    existingSpans.add(`${e.start}-${e.end}`);
  }
  let id = existing.length;

  // Detect organizations by Chinese suffix
  const orgSuffixes = ['公司', '大学', '集团', '科技', '实验室', '研究院', '银行', '基金会', '医院'];
  const orgSuffixPattern = new RegExp(`[\\u4e00-\\u9fff]{2,}(?:${orgSuffixes.join('|')})`, 'g');
  let match: RegExpExecArray | null;
  while ((match = orgSuffixPattern.exec(text)) !== null) {
    const key = `${match.index}-${match.index + match[0].length}`;
    if (!existingSpans.has(key)) {
      entities.push({ id: `e${id++}`, text: match[0], type: 'ORG', start: match.index, end: match.index + match[0].length });
      existingSpans.add(key);
    }
  }

  // Detect locations from small built-in list
  const locList = ['北京', '上海', '深圳', '杭州', '广州', '成都', '南京', '中国', '美国', '英国', '日本', '南非', '法国', '德国', '韩国'];
  for (const loc of locList) {
    let idx = 0;
    while ((idx = text.indexOf(loc, idx)) !== -1) {
      const key = `${idx}-${idx + loc.length}`;
      if (!existingSpans.has(key)) {
        entities.push({ id: `e${id++}`, text: loc, type: 'LOC', start: idx, end: idx + loc.length });
        existingSpans.add(key);
      }
      idx += loc.length;
    }
  }

  // Detect 2-3 character Chinese person names (simple heuristic: surname + 1-2 given name chars)
  // Only run if we have very few entities, to avoid noise
  if (existing.length + entities.length <= 2) {
    const commonSurnames = '王李张刘陈杨黄赵周吴徐孙马胡朱郭何罗高林郑梁谢唐许冯宋韩邓彭曹曾田萧潘袁蔡蒋余于杜叶程魏苏吕丁任卢姚沈钟姜崔谭陆范汪廖石金韦贾夏付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤温芦';
    const namePattern = new RegExp(`([${commonSurnames}])([\\u4e00-\\u9fff]{1,2})`, 'g');
    while ((match = namePattern.exec(text)) !== null) {
      const key = `${match.index}-${match.index + match[0].length}`;
      if (!existingSpans.has(key)) {
        // Avoid matching location names
        if (!locList.includes(match[0])) {
          entities.push({ id: `e${id++}`, text: match[0], type: 'PER', start: match.index, end: match.index + match[0].length });
          existingSpans.add(key);
        }
      }
    }
  }

  return entities;
}

function findEntities(text: string): Entity[] {
  const entities: Entity[] = [];
  let id = 0;

  const findPattern = (patterns: string[], type: 'PER' | 'ORG' | 'LOC' | 'MISC') => {
    for (const pattern of patterns) {
      const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'g');
      let match;
      while ((match = regex.exec(text)) !== null) {
        entities.push({
          id: `e${id++}`,
          text: match[0],
          type,
          start: match.index,
          end: match.index + match[0].length,
        });
      }
    }
  };

  findPattern(PER_PATTERNS, 'PER');
  findPattern(ORG_PATTERNS, 'ORG');
  findPattern(LOC_PATTERNS, 'LOC');
  findPattern(MISC_PATTERNS, 'MISC');

  // Apply fallback extraction for remaining text
  const fallbackEn = fallbackEnglishNER(text, entities);
  const fallbackZh = fallbackChineseNER(text, entities);

  // Merge all entities
  const allEntities = [...entities, ...fallbackEn, ...fallbackZh];

  // Sort by start position
  allEntities.sort((a, b) => a.start - b.start);

  // Remove overlapping entities (keep longer ones); also deduplicate same-span
  const filtered: Entity[] = [];
  for (const entity of allEntities) {
    let overlap = false;
    for (let i = 0; i < filtered.length; i++) {
      const existing = filtered[i];
      if (entity.start < existing.end && entity.end > existing.start) {
        if (entity.end - entity.start > existing.end - existing.start) {
          filtered[i] = entity;
        }
        overlap = true;
        break;
      }
      // Exact duplicate span
      if (entity.start === existing.start && entity.end === existing.end) {
        overlap = true;
        break;
      }
    }
    if (!overlap) filtered.push(entity);
  }

  return filtered.map((e, i) => ({ ...e, id: `e${i}` }));
}

function generateBIO(text: string, entities: Entity[]): BIOEntry[] {
  const words = text.split(/(\s+|[，。！？、；：""''（）《》【】，])/).filter(w => w.length > 0);
  const bio: BIOEntry[] = [];
  let currentPos = 0;

  for (const word of words) {
    const wordStart = currentPos;
    const wordEnd = currentPos + word.length;
    let found = false;

    for (const entity of entities) {
      if (wordStart >= entity.start && wordEnd <= entity.end) {
        const isBegin = wordStart === entity.start;
        bio.push({
          word,
          tag: isBegin ? `B-${entity.type}` : `I-${entity.type}`,
        });
        found = true;
        break;
      }
    }

    if (!found) {
      bio.push({ word, tag: 'O' });
    }

    currentPos += word.length;
  }

  return bio;
}

// --- Relation extraction ---
const RELATION_RULES: {
  sourceTypes: string[];
  targetTypes: string[];
  keywords: string[];
  relation: string;
}[] = [
  { sourceTypes: ['PER'], targetTypes: ['ORG'], keywords: ['founded', '创立', '创办', 'created', 'established', 'started', 'founder'], relation: 'FOUNDER_OF' },
  { sourceTypes: ['PER'], targetTypes: ['ORG'], keywords: ['CEO', 'ceo', 'chief', 'president', 'leader', 'head', '领导', '总裁', '首席执行官', '接任', '出任'], relation: 'CEO_OF' },
  { sourceTypes: ['ORG'], targetTypes: ['LOC'], keywords: ['headquartered', 'located', 'based', '总部', '位于', '坐落', '地处'], relation: 'HEADQUARTERED_IN' },
  { sourceTypes: ['ORG'], targetTypes: ['ORG'], keywords: ['acquired', '收购', 'merged', '合并', 'bought', 'purchased'], relation: 'ACQUIRED' },
  { sourceTypes: ['PER'], targetTypes: ['LOC'], keywords: ['born', 'born in', '出生于', '来自'], relation: 'BORN_IN' },
  { sourceTypes: ['ORG'], targetTypes: ['MISC'], keywords: ['developed', 'created', 'launched', '开发', '发布', '推出', '发展'], relation: 'DEVELOPED' },
  { sourceTypes: ['PER'], targetTypes: ['PER'], keywords: ['successor', 'predecessor', 'mentor', 'partner', 'collaborated', '合作', '接替'], relation: 'COLLEAGUE' },
];

function extractRelations(entities: Entity[], text: string): Relation[] {
  const relations: Relation[] = [];
  const seenPairs = new Set<string>();
  let id = 0;

  const { sentences } = splitSentences(text);

  // Helper: find the shortest sentence containing both entity texts
  function findRelevantSentence(source: Entity, target: Entity): string | null {
    let best: string | null = null;
    const sourceText = source.text;
    const targetText = target.text;
    for (const sent of sentences) {
      if (sent.includes(sourceText) && sent.includes(targetText)) {
        if (best === null || sent.length < best.length) {
          best = sent;
        }
      }
    }
    // Fall back to full text only if entities are the same or we can't find a sentence
    if (!best && sourceText !== targetText) {
      // Check if they appear close together (within 100 chars)
      const minStart = Math.min(source.start, target.start);
      const maxEnd = Math.max(source.end, target.end);
      if (maxEnd - minStart <= 150) {
        best = text.slice(
          Math.max(0, minStart - 20),
          Math.min(text.length, maxEnd + 20)
        );
      }
    }
    return best;
  }

  for (let i = 0; i < entities.length; i++) {
    for (let j = 0; j < entities.length; j++) {
      if (i === j) continue;

      const source = entities[i];
      const target = entities[j];

      const relevantSentence = findRelevantSentence(source, target);
      const contextText = relevantSentence || text;

      for (const rule of RELATION_RULES) {
        if (rule.sourceTypes.includes(source.type) && rule.targetTypes.includes(target.type)) {
          const hasKeyword = rule.keywords.some(kw =>
            contextText.toLowerCase().includes(kw.toLowerCase())
          );

          if (hasKeyword) {
            const pairKey = `${source.text}|${target.text}|${rule.relation}`;
            if (seenPairs.has(pairKey)) continue;
            seenPairs.add(pairKey);

            relations.push({
              id: `r${id++}`,
              source: source.text,
              target: target.text,
              relation: rule.relation,
              sourceType: source.type,
              targetType: target.type,
              method: 'keyword' as const,
              confidence: 0.85,
            });
          }
        }
      }
    }
  }

  // Only add heuristic relations for remaining unconnected entity pairs
  // Heuristic: PER -> ORG (WORKS_FOR) and ORG -> LOC (LOCATED_IN) for entities
  // that appear in the same sentence but without keyword evidence
  if (id < 6) {
    const perEntities = entities.filter(e => e.type === 'PER');
    const orgEntities = entities.filter(e => e.type === 'ORG');
    const locEntities = entities.filter(e => e.type === 'LOC');

    for (const per of perEntities) {
      for (const org of orgEntities) {
        const pairKey = `${per.text}|${org.text}|WORKS_FOR`;
        if (seenPairs.has(pairKey)) continue;

        // Only create heuristic edge if they co-occur in a sentence
        const contextText = findRelevantSentence(per, org);
        if (contextText && id < 4) {
          seenPairs.add(pairKey);
          relations.push({
            id: `r${id++}`,
            source: per.text,
            target: org.text,
            relation: 'WORKS_FOR',
            sourceType: per.type,
            targetType: org.type,
            method: 'heuristic' as const,
            confidence: 0.5,
          });
        }
      }
    }

    for (const org of orgEntities) {
      for (const loc of locEntities) {
        const pairKey = `${org.text}|${loc.text}|LOCATED_IN`;
        if (seenPairs.has(pairKey)) continue;

        const contextText = findRelevantSentence(org, loc);
        if (contextText && id < 6) {
          seenPairs.add(pairKey);
          relations.push({
            id: `r${id++}`,
            source: org.text,
            target: loc.text,
            relation: 'LOCATED_IN',
            sourceType: org.type,
            targetType: loc.type,
            method: 'heuristic' as const,
            confidence: 0.5,
          });
        }
      }
    }
  }

  return relations;
}

export function extractInformation(text: string): ExtractionResult {
  const entities = findEntities(text);
  const bio = generateBIO(text, entities);
  const relations = extractRelations(entities, text);

  return { entities, bio, relations };
}
