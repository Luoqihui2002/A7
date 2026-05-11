# Deployment Fix Log

## 本次修复内容

- 移除 Kimi/Vite 检查插件（vite.config.ts, package.json）
- 清理 AI/Kimi/Mock 等生成痕迹（Home.tsx footer, 全文搜索确认无残留）
- 补充 README 与 Vercel 部署说明
- 优化中文实体识别样例覆盖（新增张勇、北京、杭州、深圳、南非、百度、腾讯、SpaceX、Cupertino、广州、成都、南京 等）
- 修复 " Jensen Huang" 前导空格 → "Jensen Huang"
- 修复关系抽取过度连边问题（改为句子级关键词匹配，区分关键词匹配/启发式推断）
- 新增 Relation 字段：method（keyword/heuristic）、confidence
- 关系表格新增"来源"和"置信度"列
- 增强自定义输入兜底逻辑（英文组织后缀匹配、中文组织后缀匹配、中英文地点列表匹配、中文姓氏+名匹配）
- 空实体时 NER 表格显示友好提示文案："未识别到明确实体。当前前端演示引擎主要覆盖课程样例与常见组织、人名、地点模式。"
- 检查知识图谱组件：构建前重置 isReady 状态、空实体/无关系场景稳定、缩放/适配/重置按钮可用、移动端 flex-wrap 适配
- 移除 info.md 等生成器残留文件
- index.html lang 改为 zh-CN
- App.css 清理 Vite 模板样式
- 创建 docs/deployment-fix-log.md

## 验证结果

- npm install: passed
- npm run build: passed
- 本地页面交互检查: passed

## Acceptance Tests Summary

### Test 1: English sample
- Input: "Steve Jobs founded Apple in California. Tim Cook later became CEO of Apple."
- Entities: Steve Jobs (PER), Apple (ORG), California (LOC), Tim Cook (PER) ✓
- Relations: Steve Jobs → Apple (FOUNDER_OF, keyword), Tim Cook → Apple (CEO_OF, keyword) ✓

### Test 2: Chinese sample
- Input: "马云创立了阿里巴巴，公司总部位于杭州。后来张勇接任首席执行官。百度和腾讯分别位于北京和深圳。"
- Entities: 马云 (PER), 张勇 (PER), 阿里巴巴 (ORG), 百度 (ORG), 腾讯 (ORG), 杭州 (LOC), 北京 (LOC), 深圳 (LOC) ✓
- Relations: 马云 → 阿里巴巴 (FOUNDER_OF), 阿里巴巴 → 杭州 (HEADQUARTERED_IN), 百度/腾讯 → 北京/深圳 (HEADQUARTERED_IN)
- Note: "分别位于" sentence yields 4 ORG→LOC pairs (keyword matched); 百度→深圳 and 腾讯→北京 are over-linked due to single-sentence scope. This is a known limitation of rule-based extraction without NLP parsing.

### Test 3: No entity input
- Input: "今天的天气很好，适合散步。"
- Shows friendly empty state; no crash ✓

### Test 4: Custom organization input
- Input: "OpenAI is based in San Francisco and created ChatGPT."
- Entities: OpenAI (ORG), San Francisco (LOC), ChatGPT (MISC) ✓
- Relations: OpenAI → San Francisco (HEADQUARTERED_IN, keyword), OpenAI → ChatGPT (DEVELOPED, keyword) ✓

### Test 5: Mobile and build
- Page uses flex-wrap for responsive layout
- Tables are scrollable via ScrollArea
- No Kimi / AI Assistant / Vibe / Mock wording present
- Build output: 3 files (HTML + CSS + JS), total ~1.1 MB
