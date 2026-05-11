# 信息抽取与知识图谱构建系统

## 项目简介

本项目是一个面向 NLP 课程的信息抽取与知识图谱可视化实验平台，用于展示命名实体识别、BIO 标注、实体关系抽取和知识图谱构建流程。

## 功能模块

1. 命名实体识别（Named Entity Recognition）
2. BIO 序列标注
3. 实体关系抽取（Relation Extraction）
4. 知识图谱交互可视化（Knowledge Graph Visualization）

## 技术栈

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- vis-network

## 本地运行

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
```

## Vercel 部署

Vercel 配置如下：

- **Root Directory**: `app`
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

## 说明

本项目采用 React/Vite 作为现代 Web 技术栈，结合 vis-network 实现知识图谱可视化，完成从文本输入、实体识别、BIO 标注、关系抽取到图谱展示的完整信息抽取链路。

本项目采用前端规则引擎进行课程概念演示，不等同于工业级 NLP 模型输出。
