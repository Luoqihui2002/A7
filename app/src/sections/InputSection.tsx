import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, FileText, Trash2, Zap } from 'lucide-react';

interface InputSectionProps {
  onExtract: (text: string) => void;
  isProcessing: boolean;
}

const SAMPLE_TEXTS = [
  {
    label: '英文样例',
    text: 'Steve Jobs founded Apple in California. He served as CEO and led the development of iPhone and iPad. Tim Cook later became his successor and continues to lead the company headquartered in Cupertino, California.',
  },
  {
    label: '中文样例',
    text: '马云创立了阿里巴巴，公司总部位于杭州。后来张勇接任首席执行官，推动了人工智能和云计算业务的发展。百度和腾讯也是中国的科技巨头，分别位于北京和深圳。',
  },
  {
    label: '复杂样例',
    text: 'Elon Musk founded Tesla and SpaceX. He was born in South Africa and later moved to California. Tesla developed the Model S electric car and is headquartered in Austin, Texas. OpenAI created ChatGPT, and Sam Altman serves as its CEO.',
  },
];

export default function InputSection({ onExtract, isProcessing }: InputSectionProps) {
  const [text, setText] = useState(SAMPLE_TEXTS[0].text);

  const handleExtract = useCallback(() => {
    if (text.trim()) {
      onExtract(text);
    }
  }, [text, onExtract]);

  const handleSample = useCallback((sampleText: string) => {
    setText(sampleText);
  }, []);

  const handleClear = useCallback(() => {
    setText('');
  }, []);

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            文本输入
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs font-normal">
              支持中英文
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2 flex-wrap">
          {SAMPLE_TEXTS.map((sample) => (
            <Button
              key={sample.label}
              variant="outline"
              size="sm"
              className="text-xs h-8"
              onClick={() => handleSample(sample.text)}
            >
              {sample.label}
            </Button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-8 text-slate-500"
            onClick={handleClear}
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" />
            清空
          </Button>
        </div>
        
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="请输入或粘贴一段文本（中英文均可），系统将自动识别命名实体、抽取关系并构建知识图谱..."
          className="min-h-[140px] resize-y font-mono text-sm leading-relaxed"
        />
        
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {text.length} 字符
          </span>
          <Button
            onClick={handleExtract}
            disabled={isProcessing || !text.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isProcessing ? (
              <>
                <Zap className="w-4 h-4 mr-2 animate-pulse" />
                处理中...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                开始抽取
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
