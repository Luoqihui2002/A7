import { useEffect, useRef, useState, useCallback } from 'react';
import { Network, DataSet } from 'vis-network/standalone';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GitGraph, RotateCcw, ZoomIn, ZoomOut, Move, Maximize } from 'lucide-react';
import type { Entity, Relation } from '@/types/ie';
import { ENTITY_COLORS, ENTITY_LABELS } from '@/types/ie';

interface GraphSectionProps {
  entities: Entity[];
  relations: Relation[];
}

export default function GraphSection({ entities, relations }: GraphSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<Network | null>(null);
  const [isReady, setIsReady] = useState(false);

  const buildGraph = useCallback(() => {
    if (!containerRef.current || entities.length === 0) {
      setIsReady(false);
      return;
    }

    setIsReady(false);

    // Destroy previous network before creating a new one
    if (networkRef.current) {
      networkRef.current.destroy();
      networkRef.current = null;
    }

    // Create unique nodes from entities
    const uniqueEntities = new Map<string, Entity>();
    for (const entity of entities) {
      if (!uniqueEntities.has(entity.text)) {
        uniqueEntities.set(entity.text, entity);
      }
    }

    const nodes = new DataSet(
      Array.from(uniqueEntities.values()).map((entity) => {
        const colors = ENTITY_COLORS[entity.type];
        return {
          id: entity.text,
          label: entity.text,
          title: `${entity.text}\n类型: ${ENTITY_LABELS[entity.type]} (${entity.type})`,
          color: {
            background: colors.bg,
            border: colors.border,
            highlight: { background: colors.bg, border: colors.text },
            hover: { background: colors.bg, border: colors.text },
          },
          font: { color: colors.text, size: 14, face: 'system-ui' },
          shape: 'dot',
          size: entity.type === 'ORG' ? 28 : entity.type === 'PER' ? 24 : 20,
          borderWidth: 2,
          shadow: { enabled: true, color: 'rgba(0,0,0,0.1)', size: 8, x: 2, y: 2 },
        };
      })
    );

    const edges = new DataSet(
      relations.map((relation) => ({
        id: relation.id,
        from: relation.source,
        to: relation.target,
        label: relation.relation,
        title: `${relation.source} → ${relation.relation} → ${relation.target}`,
        arrows: { to: { enabled: true, scaleFactor: 0.8 } },
        color: { color: '#94a3b8', highlight: '#3b82f6', hover: '#3b82f6' },
        font: { color: '#475569', size: 11, align: 'middle', background: 'rgba(255,255,255,0.8)' },
        smooth: { type: 'cubicBezier', forceDirection: 'horizontal', roundness: 0.4 },
        width: 1.5,
      })) as any
    );

    const options = {
      nodes: {
        borderWidth: 2,
        shadow: true,
      },
      edges: {
        width: 1.5,
        shadow: false,
        smooth: {
          enabled: true,
          type: 'continuous' as const,
          roundness: 0.5,
        },
      },
      physics: {
        enabled: true,
        barnesHut: {
          gravitationalConstant: -3000,
          centralGravity: 0.3,
          springLength: 150,
          springConstant: 0.04,
          damping: 0.09,
          avoidOverlap: 0.5,
        },
        stabilization: {
          enabled: true,
          iterations: 1000,
          updateInterval: 50,
        },
      },
      interaction: {
        hover: true,
        tooltipDelay: 200,
        dragNodes: true,
        dragView: true,
        zoomView: true,
        navigationButtons: false,
      },
      layout: {
        randomSeed: 42,
      },
    };

    const network = new Network(containerRef.current, { nodes, edges: edges as any }, options);
    networkRef.current = network;

    network.once('stabilizationIterationsDone', () => {
      setIsReady(true);
      network.fit({ animation: { duration: 500, easingFunction: 'easeInOutQuad' } });
    });
  }, [entities, relations]);

  useEffect(() => {
    buildGraph();
    return () => {
      if (networkRef.current) {
        networkRef.current.destroy();
        networkRef.current = null;
      }
    };
  }, [buildGraph]);

  const handleFit = () => {
    networkRef.current?.fit({ animation: { duration: 500, easingFunction: 'easeInOutQuad' } });
  };

  const handleZoomIn = () => {
    const scale = networkRef.current?.getScale() || 1;
    networkRef.current?.moveTo({ scale: scale * 1.2, animation: { duration: 300, easingFunction: 'easeInOutQuad' } });
  };

  const handleZoomOut = () => {
    const scale = networkRef.current?.getScale() || 1;
    networkRef.current?.moveTo({ scale: scale * 0.8, animation: { duration: 300, easingFunction: 'easeInOutQuad' } });
  };

  const nodeCounts = entities.reduce((acc, e) => {
    acc[e.type] = (acc[e.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <GitGraph className="w-5 h-5 text-rose-600" />
            模块 3：知识图谱交互可视化
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex gap-2 mr-2 flex-wrap">
              {Object.entries(nodeCounts).map(([type, count]) => (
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
              <Badge variant="secondary" className="text-xs">
                关系: {relations.length}
              </Badge>
            </div>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={handleZoomIn} title="放大">
                <ZoomIn className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={handleZoomOut} title="缩小">
                <ZoomOut className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={handleFit} title="适配视图">
                <Maximize className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={buildGraph} title="重置布局">
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <div
            ref={containerRef}
            className="w-full h-[500px] bg-slate-50 rounded-lg border border-slate-200"
          />
          {entities.length > 0 && !isReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-50/80 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500">
                <Move className="w-5 h-5 animate-bounce" />
                <span className="text-sm">图谱布局计算中...</span>
              </div>
            </div>
          )}
          {entities.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-50 rounded-lg">
              <div className="text-center text-slate-400">
                <GitGraph className="w-10 h-10 mx-auto mb-2 opacity-40" />
                <p className="text-sm">暂无数据</p>
                <p className="text-xs mt-1">输入文本并点击"开始抽取"后，知识图谱将在此渲染</p>
              </div>
            </div>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
          <div className="flex gap-3 text-xs text-slate-500 flex-wrap">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />
              拖拽节点
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              滚轮缩放
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
              悬停查看详情
            </span>
          </div>
          <p className="text-xs text-slate-400">
            共 {entities.length} 个实体节点，{relations.length} 条关系边
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
