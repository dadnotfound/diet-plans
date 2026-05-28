---
name: diet-plans
description: |
  智能菜谱搭配生成器，为3人及以上成年人提供家常正餐的菜品搭配方案。
  
  基于用户的口味偏好、营养需求、时令信息和饮食禁忌，智能推荐符合膳食指南的正餐搭配。
  
  使用场景：日常家庭聚餐、朋友聚会、健康饮食规划等
  
  触发词：菜谱搭配、菜单推荐、家常菜搭配、营养配餐、时令菜单
metadata:
  version: "2.0.0"
  requires:
    bins: []
  author: "奈思"
---

# diet-plans - 智能菜谱搭配生成器

> 为3人及以上成年人，基于口味、营养、时令和偏好，提供家常正餐的菜品搭配方案

## 工作流程

### 第一步：理解用户需求
接收用户的饮食偏好，包括：
- 用餐人数和地点
- 饮食风格偏好（下饭、下酒、低GI、轻断食）
- 口味偏好和忌口
- 时令信息

### 第二步：偏好确认处理
当用户提供模糊的偏好信息时，主动追问确认：
- "不喜欢宫保鸡丁" → 是讨厌这道菜本身、某种食材还是某种味型？
- "爱吃红烧肉" → 确认具体的菜品名称和特征

### 第三步：时令过滤分析
基于当前日期和地点，判断时令蔬菜：
- 优先推荐当季蔬菜
- 标记反季节蔬菜并降级或排除
- 结合±30天缓冲期处理季节过渡

### 第四步：菜谱智能匹配
从50道核心菜谱中，根据以下维度进行匹配：
1. **营养合理性**（40%）：
   - 蔬菜占1/2
   - 深色蔬菜≥蔬菜总量1/2
   - 蛋白质来源多样性
   
2. **口味协调性**（30%）：
   - 味型不重复
   - 口感互补
   - 烹饪技法多样
   
3. **时令优先性**（20%）：
   - 当季蔬菜优先
   - 时令评分机制
   
4. **用户偏好**（10%）：
   - favorites优先
   - dislikes排除

### 第五步：生成搭配方案
输出包含：
- 菜品组合清单
- 搭配理由和关键步骤提示
- 营养分析结果
- 购物清单（主要食材和特殊香料）

## 输入参数

```json
{
  "num_people": 4,
  "location": "湖北武汉",
  "meal_style": "下饭菜",
  "flavor_tags": ["咸鲜", "微辣"],
  "dislikes": [
    {"item_type": "ingredient", "item_value": "香菜", "confirmed": true}
  ],
  "favorites": [
    {"item_type": "dish", "item_value": "蒜苔炒肉丝", "confirmed": true}
  ],
  "current_date": "2025-05-28"
}
```

## 输出格式

```json
{
  "status": "success",
  "menu_theme": "初夏时令下饭菜",
  "dishes": [
    {
      "name": "蒜苔炒肉丝",
      "role": "主荤",
      "pot": "炒锅",
      "reasoning": "来自您的爱吃列表",
      "key_tip": "肉丝用生抽腌制10分钟",
      "flavor_profile": "咸鲜微辣",
      "seasonal_note": "蒜苔为5月时令蔬菜"
    }
  ],
  "nutrition_analysis": {
    "protein_sources": ["猪肉", "鸡蛋"],
    "vegetable_variety": "包含茎叶类、瓜果类",
    "macro_structure": "蔬菜占1/2，深色蔬菜占蔬菜总量的60%",
    "dietary_assessment": "符合膳食指南"
  },
  "shopping_list": {
    "main_ingredients": ["猪里脊肉", "蒜苔", "苋菜"],
    "special_seasonings": ["生抽", "豆瓣酱"]
  }
}
```

## 确认机制

当用户提供未确认的偏好时，返回需要确认的信息：

```json
{
  "status": "confirmation_needed",
  "confirmation_required": [
    {
      "original_value": "宫保鸡丁",
      "question": "关于您不喜欢的'宫保鸡丁'，您更倾向于：",
      "options": [
        {"item_type": "dish", "item_value": "宫保鸡丁", "display": "就是这道菜，以后别推"},
        {"item_type": "ingredient", "item_value": "花生", "display": "主要是不吃里面的花生"},
        {"item_type": "ingredient", "item_value": "鸡肉", "display": "其实是不喜欢吃鸡肉"},
        {"item_type": "flavor", "item_value": "糊辣荔枝味", "display": "不喜欢这种甜酸带辣的口味"}
      ]
    }
  ]
}
```

## 核心约束

### 范围内（In Scope）
- 3人及以上正餐搭配
- 家常菜优先，工序简单
- 四种炊具：炒锅、平底锅、小汤锅、空气炸锅
- 基于膳食指南的营养分析
- 武汉时令蔬菜推荐

### 范围外（Out of Scope）
- 精确卡路里计算
- 烹饪时间管理
- 用户ID和状态持久化
- 动态学习偏好
- 宴席大菜推荐

## 使用示例

### 示例1：标准家庭聚餐
```
输入：4人，湖北武汉，下饭菜，口味咸鲜微辣，讨厌香菜
输出：蒜苔炒肉丝 + 清蒸武昌鱼 + 蒜蓉苋菜 + 冬瓜汤
分析：荤素搭配合理，深色蔬菜充足，时令食材优先
```

### 示例2：健康轻食
```
输入：3人，低GI，清淡口味，喜欢豆腐
输出：蒜蓉菠菜 + 蒸蛋羹 + 凉拌黄瓜 + 莲藕排骨汤
分析：高纤维低GI，蛋白质来源多样，色彩丰富
```

## 资源文件

- `assets/recipes/recipes_core.json`: 50道核心菜谱库
- `assets/ingredients/seasonal_vegetables.json`: 武汉时令蔬菜数据库
- `references/algorithm_design.md`: 算法设计文档
- `references/dietary_guidelines.md`: 膳食指南参考



## 输出格式

\n\n## 确认机制\n\n当用户提供未确认的偏好时，返回需要确认的信息：\n\n\n\n## 核心约束\n\n### 范围内（In Scope）\n- 3人及以上正餐搭配\n- 家常菜优先，工序简单\n- 四种炊具：炒锅、平底锅、小汤锅、空气炸锅\n- 基于膳食指南的营养分析\n- 武汉时令蔬菜推荐\n\n### 范围外（Out of Scope）\n- 精确卡路里计算\n- 烹饪时间管理\n- 用户ID和状态持久化\n- 动态学习偏好\n- 宴席大菜推荐\n\n## 使用示例\n\n### 示例1：标准家庭聚餐\n\n\n### 示例2：健康轻食\n\n\n## 资源文件\n\n- : 50道核心菜谱库\n- : 武汉时令蔬菜数据库\n- : 算法设计文档\n- : 膳食指南参考\n\n---\n\n本技能严格遵循用户定义的范围边界，确保输出的实用性、准确性和易用性。
