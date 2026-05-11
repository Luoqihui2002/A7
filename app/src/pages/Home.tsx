import { useState, useCallback } from 'react';
import Header from '@/sections/Header';
import InputSection from '@/sections/InputSection';
import NERSection from '@/sections/NERSection';
import RelationSection from '@/sections/RelationSection';
import GraphSection from '@/sections/GraphSection';
import { extractInformation } from '@/lib/extraction';
import type { ExtractionResult } from '@/types/ie';

export default function Home() {
  const [result, setResult] = useState<ExtractionResult | null>(null);
  const [text, setText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleExtract = useCallback((inputText: string) => {
    setText(inputText);
    setIsProcessing(true);

    // Simulate processing delay for realism
    setTimeout(() => {
      const extractionResult = extractInformation(inputText);
      setResult(extractionResult);
      setIsProcessing(false);
    }, 600);
  }, []);

  return (
    <div className="min-h-screen bg-slate-100">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6 pb-12">
        <InputSection onExtract={handleExtract} isProcessing={isProcessing} />
        
        {result && (
          <>
            <NERSection
              entities={result.entities}
              bio={result.bio}
              text={text}
            />
            
            <RelationSection relations={result.relations} />
            
            <GraphSection
              entities={result.entities}
              relations={result.relations}
            />
          </>
        )}

        {!result && (
          <div className="text-center py-12 bg-white rounded-lg border border-slate-200 shadow-sm">
            <div className="text-slate-400 mb-2">
              <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <p className="text-lg font-medium text-slate-500">等待输入</p>
              <p className="text-sm text-slate-400 mt-1">请在上方输入文本，点击"开始抽取"查看结果</p>
            </div>
            <div className="flex justify-center gap-4 mt-4 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded bg-blue-400 inline-block" />
                命名实体识别
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded bg-emerald-400 inline-block" />
                关系抽取
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded bg-rose-400 inline-block" />
                知识图谱
              </span>
            </div>
          </div>
        )}
      </main>

      <footer className="bg-slate-900 text-slate-400 py-4 text-center text-xs">
        <p>信息抽取与知识图谱构建系统 | 基于前端规则引擎演示 NER、RE 与 KG 可视化流程</p>
        <p className="mt-1">Built with React + TypeScript + vis-network + Tailwind CSS + shadcn/ui</p>
      </footer>
    </div>
  );
}
