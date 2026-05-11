#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
信息抽取与知识图谱构建系统 - 核心 Python 代码
Week 8 随堂 Vibe 实验

本文件包含：
1. 命名实体识别 (NER) 与 BIO 标注
2. 实体关系抽取 (Relation Extraction)
3. 知识图谱构建与可视化

作者: [学生姓名]
工具: Python 3.10+, spaCy, networkx, matplotlib
LLM: Kimi (Moonshot AI)
"""

import re
import json
from dataclasses import dataclass, asdict
from typing import List, Dict, Tuple, Optional
from collections import defaultdict

# 尝试导入 spaCy；若未安装则使用基于规则的回退方案
try:
    import spacy
    SPACY_AVAILABLE = True
except ImportError:
    SPACY_AVAILABLE = False
    print("[警告] spaCy 未安装，将使用基于规则的 Mock 实体识别。")
    print("       安装命令: pip install spacy && python -m spacy download zh_core_web_sm en_core_web_sm")

try:
    import networkx as nx
    NETWORKX_AVAILABLE = True
except ImportError:
    NETWORKX_AVAILABLE = False
    print("[警告] networkx 未安装，图谱结构将以字典形式返回。")

try:
    import matplotlib.pyplot as plt
    MATPLOTLIB_AVAILABLE = True
except ImportError:
    MATPLOTLIB_AVAILABLE = False


@dataclass
class Entity:
    """命名实体"""
    text: str
    type: str  # PER, ORG, LOC, MISC
    start: int
    end: int


@dataclass
class BIOEntry:
    """BIO 标注条目"""
    word: str
    tag: str


@dataclass
class Relation:
    """实体关系三元组"""
    source: str
    target: str
    relation: str
    source_type: str
    target_type: str


class NERExtractor:
    """
    命名实体识别器
    支持基于 spaCy 的识别（若安装）或基于规则的 Mock 识别
    """

    # Mock 实体词典（用于演示）
    PER_PATTERNS = [
        'Steve Jobs', 'Bill Gates', 'Elon Musk', 'Tim Cook', 'Jeff Bezos',
        'Mark Zuckerberg', 'Satya Nadella', 'Sundar Pichai', 'Sam Altman',
        '马云', '马化腾', '李彦宏', '雷军', '任正非', '刘强东', '张一鸣',
        '张勇', 'Mary Barra', 'Lisa Su',
    ]
    ORG_PATTERNS = [
        'Apple', 'Microsoft', 'Google', 'Amazon', 'Meta', 'Tesla', 'OpenAI', 'NVIDIA',
        'IBM', 'Intel', 'AMD', 'Oracle', 'Salesforce', 'Netflix', 'Adobe',
        '阿里巴巴', '腾讯', '百度', '华为', '小米', '字节跳动', '京东', '美团',
        'University of California', 'Stanford University', 'MIT',
    ]
    LOC_PATTERNS = [
        'California', 'New York', 'Texas', 'Florida', 'Washington',
        'London', 'Paris', 'Tokyo', 'Beijing', 'Shanghai', 'Shenzhen',
        'Hangzhou', 'Guangzhou', 'Chengdu', 'Los Angeles', 'San Francisco',
        'Seattle', 'Boston', 'Austin', 'Silicon Valley', '深圳', '杭州', '北京',
    ]
    MISC_PATTERNS = [
        'iPhone', 'iPad', 'MacBook', 'Windows', 'Android', 'ChatGPT', 'GPT-4',
        '人工智能', '机器学习', '深度学习', '大数据', '云计算', '区块链',
    ]

    ENTITY_LABELS = {
        'PER': '人物',
        'ORG': '组织',
        'LOC': '地点',
        'MISC': '其他',
    }

    def __init__(self):
        self.nlp = None
        if SPACY_AVAILABLE:
            try:
                # 优先尝试中文模型，若失败则尝试英文
                self.nlp = spacy.load('zh_core_web_sm')
            except OSError:
                try:
                    self.nlp = spacy.load('en_core_web_sm')
                except OSError:
                    print("[提示] spaCy 模型未下载，使用 Mock 规则引擎。")

    def extract_entities(self, text: str) -> List[Entity]:
        """抽取命名实体"""
        if self.nlp is not None:
            return self._spacy_extract(text)
        return self._rule_extract(text)

    def _spacy_extract(self, text: str) -> List[Entity]:
        """使用 spaCy 进行实体识别"""
        doc = self.nlp(text)
        entities = []
        for ent in doc.ents:
            # 映射 spaCy 标签到我们的体系
            etype = self._map_spacy_label(ent.label_)
            if etype:
                entities.append(Entity(
                    text=ent.text,
                    type=etype,
                    start=ent.start_char,
                    end=ent.end_char,
                ))
        return self._deduplicate(entities)

    def _map_spacy_label(self, label: str) -> Optional[str]:
        """将 spaCy 标签映射到统一体系"""
        mapping = {
            'PERSON': 'PER',
            'ORG': 'ORG',
            'GPE': 'LOC',
            'LOC': 'LOC',
            'FAC': 'LOC',
            'PRODUCT': 'MISC',
            'WORK_OF_ART': 'MISC',
            'EVENT': 'MISC',
        }
        return mapping.get(label)

    def _rule_extract(self, text: str) -> List[Entity]:
        """基于规则的 Mock 实体识别"""
        entities = []
        patterns_map = [
            (self.PER_PATTERNS, 'PER'),
            (self.ORG_PATTERNS, 'ORG'),
            (self.LOC_PATTERNS, 'LOC'),
            (self.MISC_PATTERNS, 'MISC'),
        ]

        for patterns, etype in patterns_map:
            for pattern in patterns:
                escaped = re.escape(pattern)
                for match in re.finditer(escaped, text):
                    entities.append(Entity(
                        text=match.group(),
                        type=etype,
                        start=match.start(),
                        end=match.end(),
                    ))

        return self._deduplicate(sorted(entities, key=lambda e: e.start))

    def _deduplicate(self, entities: List[Entity]) -> List[Entity]:
        """去除重叠实体，保留较长者"""
        filtered = []
        for ent in entities:
            overlap = False
            for i, existing in enumerate(filtered):
                if ent.start < existing.end and ent.end > existing.start:
                    if ent.end - ent.start > existing.end - existing.start:
                        filtered[i] = ent
                    overlap = True
                    break
            if not overlap:
                filtered.append(ent)
        return filtered

    def generate_bio(self, text: str, entities: List[Entity]) -> List[BIOEntry]:
        """
        为文本生成 BIO 序列标注
        B = Begin (实体开始)
        I = Inside (实体内部)
        O = Outside (非实体)
        """
        # 简单分词：按空格和标点分割
        tokens = re.findall(r"\w+|[\u4e00-\u9fff]|[^\w\s]", text)
        bio = []
        current_pos = 0

        for token in tokens:
            token_start = text.find(token, current_pos)
            if token_start == -1:
                token_start = current_pos
            token_end = token_start + len(token)

            found = False
            for ent in entities:
                if token_start >= ent.start and token_end <= ent.end:
                    is_begin = token_start == ent.start
                    bio.append(BIOEntry(
                        word=token,
                        tag=f"{'B' if is_begin else 'I'}-{ent.type}"
                    ))
                    found = True
                    break

            if not found:
                bio.append(BIOEntry(word=token, tag='O'))

            current_pos = token_end

        return bio


class RelationExtractor:
    """
    关系抽取器
    基于关键词规则匹配实体对之间的语义关系
    """

    RELATION_RULES = [
        {
            'source_types': ['PER'],
            'target_types': ['ORG'],
            'keywords': ['founded', '创立', '创办', 'created', 'established', 'started', 'founder', '创始人'],
            'relation': 'FOUNDER_OF',
            'label': '创始人',
        },
        {
            'source_types': ['PER'],
            'target_types': ['ORG'],
            'keywords': ['CEO', 'ceo', 'chief', 'president', 'leader', 'head', '总裁', '首席执行官', '接任', '担任'],
            'relation': 'CEO_OF',
            'label': '首席执行官',
        },
        {
            'source_types': ['ORG'],
            'target_types': ['LOC'],
            'keywords': ['headquartered', 'located', 'based', '总部', '位于', '坐落', '在'],
            'relation': 'HEADQUARTERED_IN',
            'label': '总部位于',
        },
        {
            'source_types': ['ORG'],
            'target_types': ['ORG'],
            'keywords': ['acquired', '收购', 'merged', '合并', 'bought', 'purchased'],
            'relation': 'ACQUIRED',
            'label': '收购',
        },
        {
            'source_types': ['PER'],
            'target_types': ['LOC'],
            'keywords': ['born', 'born in', '出生于', '来自'],
            'relation': 'BORN_IN',
            'label': '出生于',
        },
        {
            'source_types': ['ORG'],
            'target_types': ['MISC'],
            'keywords': ['developed', 'created', 'launched', '开发', '发布', '推出', '推动'],
            'relation': 'DEVELOPED',
            'label': '开发',
        },
        {
            'source_types': ['PER'],
            'target_types': ['PER'],
            'keywords': ['successor', 'predecessor', 'mentor', 'partner', 'collaborated', '合作', '同事'],
            'relation': 'COLLEAGUE',
            'label': '同事/合作',
        },
    ]

    def extract_relations(self, text: str, entities: List[Entity]) -> List[Relation]:
        """抽取实体间关系"""
        relations = []
        text_lower = text.lower()

        # 去重后的唯一实体列表（以文本为键）
        unique_entities = {}
        for e in entities:
            if e.text not in unique_entities:
                unique_entities[e.text] = e

        entity_texts = list(unique_entities.keys())

        # 基于关键词的规则匹配
        for i, src_text in enumerate(entity_texts):
            for j, tgt_text in enumerate(entity_texts):
                if i == j:
                    continue

                src = unique_entities[src_text]
                tgt = unique_entities[tgt_text]

                between_start = min(src.end, tgt.end)
                between_end = max(src.start, tgt.start)
                between_text = text[between_start:between_end].lower()

                for rule in self.RELATION_RULES:
                    if src.type in rule['source_types'] and tgt.type in rule['target_types']:
                        has_kw = any(kw.lower() in between_text or kw.lower() in text_lower
                                     for kw in rule['keywords'])
                        if has_kw:
                            exists = any(r.source == src_text and r.target == tgt_text
                                         and r.relation == rule['relation'] for r in relations)
                            if not exists:
                                relations.append(Relation(
                                    source=src_text,
                                    target=tgt_text,
                                    relation=rule['relation'],
                                    source_type=src.type,
                                    target_type=tgt.type,
                                ))

        # 若无关系，基于类型和邻近度生成默认关系（演示用）
        if not relations:
            relations = self._generate_default_relations(list(unique_entities.values()))

        return relations

    def _generate_default_relations(self, entities: List[Entity]) -> List[Relation]:
        """生成默认关系用于演示"""
        relations = []
        per_list = [e for e in entities if e.type == 'PER']
        org_list = [e for e in entities if e.type == 'ORG']
        loc_list = [e for e in entities if e.type == 'LOC']
        misc_list = [e for e in entities if e.type == 'MISC']

        # PER -> ORG: WORKS_FOR
        for per in per_list:
            for org in org_list:
                if len(relations) < 4:
                    relations.append(Relation(
                        source=per.text, target=org.text,
                        relation='WORKS_FOR', source_type='PER', target_type='ORG'
                    ))

        # ORG -> LOC: LOCATED_IN
        for org in org_list:
            for loc in loc_list:
                if len(relations) < 6:
                    relations.append(Relation(
                        source=org.text, target=loc.text,
                        relation='LOCATED_IN', source_type='ORG', target_type='LOC'
                    ))

        # ORG -> MISC: PRODUCED
        for org in org_list:
            for misc in misc_list:
                if len(relations) < 8:
                    relations.append(Relation(
                        source=org.text, target=misc.text,
                        relation='PRODUCED', source_type='ORG', target_type='MISC'
                    ))

        return relations


class KnowledgeGraphBuilder:
    """
    知识图谱构建器
    将实体和关系转换为 NetworkX 图结构并支持可视化
    """

    def __init__(self):
        self.graph = nx.DiGraph() if NETWORKX_AVAILABLE else None

    def build(self, entities: List[Entity], relations: List[Relation]) -> Optional[object]:
        """构建有向图"""
        if not NETWORKX_AVAILABLE:
            print("[错误] networkx 未安装，无法构建图谱。")
            return None

        self.graph = nx.DiGraph()

        # 添加节点（去重）
        seen = set()
        for ent in entities:
            if ent.text not in seen:
                self.graph.add_node(
                    ent.text,
                    type=ent.type,
                    label=ent.text,
                    category=NERExtractor.ENTITY_LABELS.get(ent.type, ent.type)
                )
                seen.add(ent.text)

        # 添加边
        for rel in relations:
            if rel.source in seen and rel.target in seen:
                self.graph.add_edge(
                    rel.source,
                    rel.target,
                    relation=rel.relation,
                    label=rel.relation,
                )

        return self.graph

    def get_statistics(self) -> Dict:
        """获取图谱统计信息"""
        if self.graph is None:
            return {}
        return {
            'nodes': self.graph.number_of_nodes(),
            'edges': self.graph.number_of_edges(),
            'density': nx.density(self.graph) if NETWORKX_AVAILABLE else 0,
        }

    def visualize(self, output_path: str = 'knowledge_graph.png', figsize: Tuple[int, int] = (12, 10)):
        """使用 matplotlib 可视化知识图谱"""
        if not NETWORKX_AVAILABLE or not MATPLOTLIB_AVAILABLE:
            print("[错误] 需要 networkx 和 matplotlib 才能可视化。")
            return

        if self.graph is None or self.graph.number_of_nodes() == 0:
            print("[错误] 图谱为空，无可视化内容。")
            return

        color_map = {
            'PER': '#3b82f6',   # blue
            'ORG': '#22c55e',   # green
            'LOC': '#f59e0b',   # amber
            'MISC': '#a855f7',  # purple
        }

        plt.figure(figsize=figsize)
        pos = nx.spring_layout(self.graph, k=2, iterations=50, seed=42)

        node_colors = [color_map.get(self.graph.nodes[n].get('type', 'MISC'), '#999') for n in self.graph.nodes()]
        node_sizes = [800 if self.graph.nodes[n].get('type') == 'ORG' else 600 for n in self.graph.nodes()]

        nx.draw_networkx_nodes(self.graph, pos, node_color=node_colors, node_size=node_sizes, alpha=0.9, edgecolors='white', linewidths=2)
        nx.draw_networkx_labels(self.graph, pos, font_size=10, font_weight='bold')
        nx.draw_networkx_edges(self.graph, pos, edge_color='#94a3b8', arrows=True, arrowsize=15, width=1.5, alpha=0.7,
                               connectionstyle='arc3,rad=0.1')

        # 边标签
        edge_labels = {(u, v): d.get('relation', '') for u, v, d in self.graph.edges(data=True)}
        nx.draw_networkx_edge_labels(self.graph, pos, edge_labels=edge_labels, font_size=8, font_color='#475569',
                                     bbox=dict(boxstyle='round,pad=0.2', facecolor='white', edgecolor='none', alpha=0.8))

        plt.title('Knowledge Graph Visualization', fontsize=14, fontweight='bold', pad=20)
        plt.axis('off')
        plt.tight_layout()
        plt.savefig(output_path, dpi=150, bbox_inches='tight', facecolor='white')
        print(f"[成功] 知识图谱已保存至: {output_path}")
        plt.show() if plt.get_fignums() else None


class InformationExtractionPipeline:
    """
    完整信息抽取流水线
    串联 NER -> BIO -> RE -> KG 的全流程
    """

    def __init__(self):
        self.ner = NERExtractor()
        self.re = RelationExtractor()
        self.kg = KnowledgeGraphBuilder()

    def process(self, text: str) -> Dict:
        """处理文本，返回完整抽取结果"""
        # Step 1: NER
        entities = self.ner.extract_entities(text)

        # Step 2: BIO
        bio = self.ner.generate_bio(text, entities)

        # Step 3: Relation Extraction
        relations = self.re.extract_relations(text, entities)

        # Step 4: Knowledge Graph
        graph = self.kg.build(entities, relations)
        stats = self.kg.get_statistics()

        return {
            'text': text,
            'entities': [asdict(e) for e in entities],
            'bio': [asdict(b) for b in bio],
            'relations': [asdict(r) for r in relations],
            'graph_stats': stats,
            'graph': graph,
        }

    def print_summary(self, result: Dict):
        """打印处理结果摘要"""
        print("=" * 60)
        print("信息抽取结果摘要")
        print("=" * 60)
        print(f"原文: {result['text'][:80]}...")
        print(f"\n实体数量: {len(result['entities'])}")
        for e in result['entities']:
            print(f"  - [{e['type']}] {e['text']} (位置: {e['start']}-{e['end']})")

        print(f"\nBIO 序列长度: {len(result['bio'])}")
        # 只展示前 20 个 token
        bio_preview = ' '.join(f"{b['word']}/{b['tag']}" for b in result['bio'][:20])
        print(f"  预览: {bio_preview} ...")

        print(f"\n关系数量: {len(result['relations'])}")
        for r in result['relations']:
            print(f"  - ({r['source']}) --[{r['relation']}]--> ({r['target']})")

        print(f"\n图谱统计: {result['graph_stats']}")
        print("=" * 60)


# ==================== 演示主函数 ====================

def main():
    """主演示函数"""
    pipeline = InformationExtractionPipeline()

    # 示例文本（英文）
    text_en = (
        "Steve Jobs founded Apple in California. "
        "He served as CEO and led the development of iPhone and iPad. "
        "Tim Cook later became his successor and continues to lead the company "
        "headquartered in Cupertino, California."
    )

    # 示例文本（中文）
    text_zh = (
        "马云创立了阿里巴巴，公司总部位于杭州。"
        "后来张勇接任首席执行官，推动了人工智能和云计算业务的发展。"
        "百度和腾讯也是中国的科技巨头，分别位于北京和深圳。"
    )

    print("\n【英文文本处理】")
    result_en = pipeline.process(text_en)
    pipeline.print_summary(result_en)

    # 保存英文知识图谱可视化
    if result_en['graph'] is not None:
        pipeline.kg.visualize('kg_english.png')

    print("\n【中文文本处理】")
    result_zh = pipeline.process(text_zh)
    pipeline.print_summary(result_zh)

    # 保存中文知识图谱可视化
    if result_zh['graph'] is not None:
        pipeline.kg.visualize('kg_chinese.png')

    # 导出 JSON 结果
    with open('extraction_result_en.json', 'w', encoding='utf-8') as f:
        json.dump({k: v for k, v in result_en.items() if k != 'graph'}, f, ensure_ascii=False, indent=2)

    with open('extraction_result_zh.json', 'w', encoding='utf-8') as f:
        json.dump({k: v for k, v in result_zh.items() if k != 'graph'}, f, ensure_ascii=False, indent=2)

    print("\n[成功] JSON 结果已保存至 extraction_result_en.json 和 extraction_result_zh.json")


if __name__ == '__main__':
    main()
