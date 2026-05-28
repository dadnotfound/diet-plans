# diet-plans 快速开始指南

## 🚀 5分钟上手

### 第一步：运行示例

```bash
# 进入项目目录
cd "/c/Users/zhhao/.claude/skills/diet-plans"

# 运行示例菜单
node simple_example_menu.js
```

### 第二步：基本使用

```javascript
const mealOptimizer = require('./scripts/meal_optimizer_fixed.js');

// 🎯 最简单的使用方式 - 只需提供人数
const menu = mealOptimizer.generateQuickMenu(4);
console.log(menu);
```

### 第三步：自定义配置

```javascript
// 📝 带偏好的使用方式
const preferences = {
  num_people: 4,
  
  // 可选参数（不提供将使用默认值）
  location: '湖北武汉',        // 默认
  meal_style: '下饭菜',        // 默认
  flavor_tags: ['咸鲜', '微辣'], // 基于meal_style推断
  dislikes: [
    { item_type: 'ingredient', item_value: '香菜' }
  ],
  favorites: [
    { item_type: 'dish', item_value: '蒜苔炒肉丝' }
  ],
  current_date: '2025-05-28'   // 默认今天
};

const result = mealOptimizer.generateMealPlan(preferences);
```

## 📋 常用场景

### 1. 家庭聚餐（4人）
```javascript
const familyMeal = mealOptimizer.generateQuickMenu(4);
// 输出：荤素搭配的4菜1汤
```

### 2. 健康轻食（3人）
```javascript
const healthyMeal = mealOptimizer.generateMealPlan({
  num_people: 3,
  meal_style: '轻食',
  flavor_tags: ['清淡']
});
```

### 3. 随机推荐
```javascript
const randomMenu = mealOptimizer.generateRandomMenu(4);
// 每次调用都会生成不同的组合
```

## 🔧 快速配置

### 修改默认设置

编辑 `scripts/config.js`：

```javascript
module.exports = {
  // 修改默认地点
  defaults: {
    location: '上海',
    mealStyle: '清淡'
  },
  
  // 调整算法权重
  weights: {
    nutrition: 0.4,
    flavor: 0.3,
    seasonal: 0.2,
    preference: 0.1
  }
};
```

### 添加新菜谱

1. 编辑 `assets/recipes/recipes_core.json`
2. 按照现有格式添加新菜谱
3. 运行测试验证：`node test/algorithm_test_fixed.js`

## 🧪 测试验证

```bash
# 运行所有测试
node test/algorithm_test_fixed.js
node test/cookware_preferences_test.js
node test/recipe_validation_test.js
```

## 🆘 遇到问题？

1. **导入错误**：确保路径正确
   ```javascript
   const mealOptimizer = require('./scripts/meal_optimizer_fixed.js');
   ```

2. **JSON错误**：检查数据文件格式
   ```bash
   node -e "console.log(require('./assets/recipes/recipes_core.json').recipes.length)"
   ```

3. **性能问题**：数据缓存已优化，第二次调用会更快

## 📚 更多文档

- [完整文档](README.md) - 详细的功能说明和API参考
- [版本历史](CHANGELOG.md) - 查看所有更新记录

---

**提示**：只需要 `generateQuickMenu()` 一个方法就能满足80%的使用场景！