import { Network, BookOpen, Database, GitGraph } from 'lucide-react';

export default function Header() {
  return (
    <header className="bg-slate-900 text-white py-6 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <GitGraph className="w-8 h-8 text-blue-400" />
          <h1 className="text-2xl font-bold tracking-tight">信息抽取与知识图谱构建系统</h1>
        </div>
        <p className="text-slate-300 text-sm ml-11">
          Information Extraction & Knowledge Graph Construction System — 命名实体识别 (NER)、关系抽取 (RE) 与交互式图谱可视化
        </p>
        <div className="flex gap-4 mt-4 ml-11">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Database className="w-3.5 h-3.5" />
            <span>NER & BIO 标注</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Network className="w-3.5 h-3.5" />
            <span>关系抽取</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <BookOpen className="w-3.5 h-3.5" />
            <span>知识图谱可视化</span>
          </div>
        </div>
      </div>
    </header>
  );
}
