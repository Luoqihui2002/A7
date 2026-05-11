import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Network, ArrowRight, Info } from 'lucide-react';
import type { Relation } from '@/types/ie';
import { ENTITY_COLORS, ENTITY_LABELS } from '@/types/ie';

interface RelationSectionProps {
  relations: Relation[];
}

const RELATION_LABELS: Record<string, string> = {
  FOUNDER_OF: '创始人',
  CEO_OF: '首席执行官',
  HEADQUARTERED_IN: '总部位于',
  LOCATED_IN: '位于',
  ACQUIRED: '收购',
  BORN_IN: '出生于',
  DEVELOPED: '开发',
  COLLEAGUE: '同事/合作',
  WORKS_FOR: '任职于',
  PRODUCED: '生产/推出',
};

const SOURCE_LABELS: Record<string, string> = {
  keyword: '关键词匹配',
  heuristic: '启发式推断',
};

export default function RelationSection({ relations }: RelationSectionProps) {
  const relationCounts = relations.reduce((acc, r) => {
    acc[r.relation] = (acc[r.relation] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Network className="w-5 h-5 text-indigo-600" />
            模块 2：实体关系抽取 (Relation Extraction)
          </CardTitle>
          <div className="flex gap-2 flex-wrap justify-end max-w-md">
            {Object.entries(relationCounts).map(([rel, count]) => (
              <Badge key={rel} variant="secondary" className="text-xs">
                {RELATION_LABELS[rel] || rel}: {count}
              </Badge>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-3 p-2.5 bg-indigo-50/50 rounded-lg border border-indigo-100 flex items-start gap-2">
          <Info className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
          <p className="text-xs text-indigo-700">
            关系抽取基于关键词规则和启发式匹配，适用于课程流程演示。
          </p>
        </div>

        <ScrollArea className="h-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">序号</TableHead>
                <TableHead>主体</TableHead>
                <TableHead className="w-24 text-center">关系</TableHead>
                <TableHead>客体</TableHead>
                <TableHead className="w-24">来源</TableHead>
                <TableHead className="w-20">置信度</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {relations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-400 py-6">
                    暂无关系数据
                  </TableCell>
                </TableRow>
              ) : (
                relations.map((relation, index) => (
                  <TableRow key={relation.id}>
                    <TableCell className="text-slate-500">{index + 1}</TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1 py-0 h-4"
                          style={{
                            borderColor: ENTITY_COLORS[relation.sourceType]?.border,
                            color: ENTITY_COLORS[relation.sourceType]?.text,
                            backgroundColor: ENTITY_COLORS[relation.sourceType]?.bg,
                          }}
                        >
                          {ENTITY_LABELS[relation.sourceType]}
                        </Badge>
                        {relation.source}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                        {RELATION_LABELS[relation.relation] || relation.relation}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1 py-0 h-4"
                          style={{
                            borderColor: ENTITY_COLORS[relation.targetType]?.border,
                            color: ENTITY_COLORS[relation.targetType]?.text,
                            backgroundColor: ENTITY_COLORS[relation.targetType]?.bg,
                          }}
                        >
                          {ENTITY_LABELS[relation.targetType]}
                        </Badge>
                        {relation.target}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={relation.method === 'keyword' ? 'default' : 'secondary'}
                        className="text-[10px]"
                      >
                        {SOURCE_LABELS[relation.method] || relation.method}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <div className="w-12 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.round(relation.confidence * 100)}%`,
                              backgroundColor: relation.confidence >= 0.7 ? '#22c55e' : '#f59e0b',
                            }}
                          />
                        </div>
                        <span className="text-xs text-slate-500">
                          {Math.round(relation.confidence * 100)}%
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollArea>

        {relations.length > 0 && (
          <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
            <p className="text-xs text-slate-500 flex items-start gap-2">
              <ArrowRight className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
              <span>
                关系抽取本质上是在图结构中为两个实体节点之间预测是否存在特定语义类型的边。
                上方表格展示了从文本中抽取到的 {relations.length} 条关系三元组 (Subject, Predicate, Object)。
              </span>
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
