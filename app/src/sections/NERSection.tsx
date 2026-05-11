import { useState } from 'react';
import type { ReactElement } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tag, Eye } from 'lucide-react';
import type { Entity, BIOEntry } from '@/types/ie';
import { ENTITY_COLORS, ENTITY_LABELS } from '@/types/ie';

interface NERSectionProps {
  entities: Entity[];
  bio: BIOEntry[];
  text: string;
}

export default function NERSection({ entities, bio, text }: NERSectionProps) {
  const [showBIO, setShowBIO] = useState(false);

  const renderHighlightedText = () => {
    if (!text || entities.length === 0) return <span className="text-slate-400">暂无数据，请先输入文本并点击"开始抽取"</span>;

    const elements: ReactElement[] = [];
    let lastEnd = 0;
    let keyIdx = 0;

    // Sort entities by position
    const sortedEntities = [...entities].sort((a, b) => a.start - b.start);

    for (const entity of sortedEntities) {
      // Add text before entity
      if (entity.start > lastEnd) {
        elements.push(
          <span key={`text-${keyIdx++}`}>{text.slice(lastEnd, entity.start)}</span>
        );
      }

      const colors = ENTITY_COLORS[entity.type];
      elements.push(
        <TooltipProvider key={`entity-${entity.id}`} delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                className="rounded px-1 py-0.5 cursor-pointer transition-all hover:brightness-95 font-medium"
                style={{
                  backgroundColor: colors.bg,
                  color: colors.text,
                  borderBottom: `2px solid ${colors.border}`,
                }}
              >
                {entity.text}
              </span>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">
              <p className="font-semibold">{entity.text}</p>
              <p className="text-slate-400">类型: {ENTITY_LABELS[entity.type]} ({entity.type})</p>
              <p className="text-slate-400">位置: [{entity.start}, {entity.end}]</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );

      lastEnd = entity.end;
    }

    // Add remaining text
    if (lastEnd < text.length) {
      elements.push(<span key={`text-${keyIdx++}`}>{text.slice(lastEnd)}</span>);
    }

    return elements;
  };

  const getBIOColor = (tag: string) => {
    if (tag === 'O') return { bg: 'transparent', text: '#94a3b8' };
    const type = tag.replace(/B-|I-/, '');
    const colors = ENTITY_COLORS[type];
    if (!colors) return { bg: 'transparent', text: '#333' };
    return {
      bg: tag.startsWith('B-') ? colors.bg : 'transparent',
      text: colors.text,
    };
  };

  const entityCounts = entities.reduce((acc, e) => {
    acc[e.type] = (acc[e.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Tag className="w-5 h-5 text-emerald-600" />
            模块 1：命名实体识别 (NER) & BIO 标注
          </CardTitle>
          <div className="flex items-center gap-3">
            <div className="flex gap-2">
              {Object.entries(entityCounts).map(([type, count]) => (
                <Badge
                  key={type}
                  variant="outline"
                  className="text-xs"
                  style={{
                    borderColor: ENTITY_COLORS[type]?.border,
                    color: ENTITY_COLORS[type]?.text,
                    backgroundColor: ENTITY_COLORS[type]?.bg,
                  }}
                >
                  {ENTITY_LABELS[type]}: {count}
                </Badge>
              ))}
            </div>
            <div className="flex items-center gap-2 border-l pl-3">
              <Checkbox
                id="bio-toggle"
                checked={showBIO}
                onCheckedChange={(checked) => setShowBIO(checked as boolean)}
              />
              <Label htmlFor="bio-toggle" className="text-xs cursor-pointer flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" />
                查看底层 BIO 标注
              </Label>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showBIO ? (
          <div className="space-y-3">
            <div className="bg-slate-50 rounded-lg p-4 font-mono text-sm leading-loose border border-slate-200">
              {bio.map((entry, i) => {
                const colors = getBIOColor(entry.tag);
                return (
                  <span key={i} className="inline-block mr-2 mb-1">
                    <span
                      className="px-1.5 py-0.5 rounded"
                      style={{
                        backgroundColor: colors.bg,
                        color: colors.text,
                      }}
                    >
                      {entry.word}
                    </span>
                    <span className="text-xs text-slate-400 ml-0.5">{entry.tag}</span>
                  </span>
                );
              })}
            </div>
            <div className="flex gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-blue-100 border border-blue-500 inline-block" />
                <span>B-PER = 人物实体起始</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-transparent border border-slate-300 inline-block" />
                <span>I-PER = 人物实体内部</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-slate-100 inline-block" />
                <span>O = 非实体</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg p-4 text-sm leading-loose border border-slate-200 min-h-[80px]">
            {renderHighlightedText()}
          </div>
        )}

        <ScrollArea className="h-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">序号</TableHead>
                <TableHead>实体文本</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>起始</TableHead>
                <TableHead>结束</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entities.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-slate-400 py-6">
                    未识别到明确实体。当前前端演示引擎主要覆盖课程样例与常见组织、人名、地点模式。
                  </TableCell>
                </TableRow>
              ) : (
                entities.map((entity, index) => (
                  <TableRow key={entity.id}>
                    <TableCell className="text-slate-500">{index + 1}</TableCell>
                    <TableCell className="font-medium">{entity.text}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="text-xs"
                        style={{
                          borderColor: ENTITY_COLORS[entity.type]?.border,
                          color: ENTITY_COLORS[entity.type]?.text,
                          backgroundColor: ENTITY_COLORS[entity.type]?.bg,
                        }}
                      >
                        {ENTITY_LABELS[entity.type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-500">{entity.start}</TableCell>
                    <TableCell className="text-slate-500">{entity.end}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
