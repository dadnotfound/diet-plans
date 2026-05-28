/**
 * [INPUT]: 依赖 scripts/meal_optimizer_fixed.js 的算法功能
 * [OUTPUT]: 测试算法的正确性和健壮性
 * [POS]: diet-plans 技能的测试模块，验证核心算法功能
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

const mealOptimizer = require('../scripts/meal_optimizer_fixed.js');

// 测试数据
const testUserPreferences = {
  num_people: 4,
  location: '湖北武汉',
  meal_style: '下饭菜',
  flavor_tags: ['咸鲜', '微辣'],
  dislikes: [
    { item_type: 'ingredient', item_value: '香菜', 'confirmed': true }
  ],
  favorites: [
    { item_type: 'dish', item_value: '蒜苔炒肉丝', 'confirmed': true }
  ],
  current_date: '2025-05-28'
};

// 测试用例1：基本功能测试
function testBasicFunctionality() {
  console.log('=== 测试1：基本功能 ===');

  try {
    const result = mealOptimizer.generateMealPlan(testUserPreferences);

    console.log('测试结果：', result.status);

    if (result.status === 'success') {
      console.log('✅ 成功生成菜单');
      console.log('菜单主题：', result.menu_theme);
      console.log('推荐菜品数量：', result.dishes.length);
      console.log('推荐菜品：');
      result.dishes.forEach(dish => {
        console.log(`  - ${dish.name} (${dish.role})`);
      });
    } else if (result.status === 'confirmation_needed') {
      console.log('⚠️ 需要确认偏好');
      console.log('需要确认的条目：', result.confirmations.length);
    } else {
      console.log('❌ 生成失败：', result.message);
    }

    return result;
  } catch (error) {
    console.log('❌ 测试失败：', error.message);
    return null;
  }
}

// 测试用例2：时令评分测试
function testSeasonalScoring() {
  console.log('\n=== 测试2：时令评分 ===');

  const testDate = new Date('2025-05-28'); // 5月底
  const testVegetables = ['蒜苔', '黄瓜', '番茄', '萝卜'];

  testVegetables.forEach(vegetable => {
    const score = mealOptimizer.calculateSeasonalScore(vegetable, testDate);
    console.log(`${vegetable}: ${score}分`);
  });
}

// 测试用例3：营养分析测试
function testNutritionAnalysis() {
  console.log('\n=== 测试3：营养分析 ===');

  // 模拟菜品数据
  const testDishes = [
    {
      recipe: {
        name: '蒜苔炒肉丝',
        ingredients: {
          main: ['猪里脊肉', '蒜苔', '青椒'],
          secondary: ['红椒'],
          seasoning: ['生抽', '料酒', '盐']
        }
      }
    },
    {
      recipe: {
        name: '清蒸武昌鱼',
        ingredients: {
          main: ['武昌鱼', '葱', '姜'],
          secondary: ['香菜'],
          seasoning: ['生抽', '料酒']
        }
      }
    },
    {
      recipe: {
        name: '蒜蓉苋菜',
        ingredients: {
          main: ['苋菜', '蒜'],
          secondary: [],
          seasoning: ['盐', '生抽']
        }
      }
    }
  ];

  const analysis = mealOptimizer.analyzeNutrition(testDishes);
  console.log('蛋白质来源：', analysis.proteinSources);
  console.log('蔬菜种类：', analysis.vegetableVariety);
  console.log('宏观结构：', analysis.macroStructure);
  console.log('膳食评估：', analysis.dietaryAssessment);
  console.log('建议：', analysis.suggestions);
}

// 测试用例4：偏好确认测试
function testPreferenceConfirmation() {
  console.log('\n=== 测试4：偏好确认 ===');

  const testPreferences = {
    dislikes: [
      { item_type: 'dish', item_value: '宫保鸡丁', confirmed: false },
      { item_type: 'ingredient', item_value: '香菜', confirmed: true }
    ],
    favorites: [
      { item_type: 'dish', item_value: '蒜苔炒肉丝', confirmed: true }
    ]
  };

  const result = mealOptimizer.handlePreferenceConfirmation(testPreferences);
  console.log('确认状态：', result.status);

  if (result.status === 'confirmation_needed') {
    console.log('需要确认的条目：', result.confirmations.length);
    result.confirmations.forEach(conf => {
      console.log('问题：', conf.question);
      console.log('选项：', conf.options.map(opt => opt.display).join(', '));
    });
  }
}

// 测试用例5：边界条件测试
function testEdgeCases() {
  console.log('\n=== 测试5：边界条件 ===');

  // 测试1：无偏好时
  const minimalPreferences = {
    num_people: 4,
    current_date: '2025-05-28'
  };

  console.log('测试1：无偏好');
  const result1 = mealOptimizer.generateMealPlan(minimalPreferences);
  console.log('结果：', result1.status);

  if (result1.status === 'success') {
    console.log('推荐菜品数量：', result1.dishes.length);
  }

  // 测试2：过于严格的偏好
  const strictPreferences = {
    num_people: 4,
    current_date: '2025-05-28',
    dislikes: [
      { item_type: 'ingredient', item_value: '猪肉', confirmed: true },
      { item_type: 'ingredient', item_value: '鸡肉', confirmed: true },
      { item_type: 'ingredient', item_value: '牛肉', confirmed: true }
    ]
  };

  console.log('\n测试2：严格限制');
  const result2 = mealOptimizer.generateMealPlan(strictPreferences);
  console.log('结果：', result2.status);

  if (result2.status === 'error') {
    console.log('错误信息：', result2.message);
  }
}

// 测试用例6：购物清单测试
function testShoppingList() {
  console.log('\n=== 测试6：购物清单 ===');

  const testDishes = [
    {
      recipe: {
        name: '蒜苔炒肉丝',
        ingredients: {
          main: ['猪里脊肉', '蒜苔'],
          secondary: ['青椒'],
          seasoning: ['生抽', '料酒', '盐']
        }
      }
    },
    {
      recipe: {
        name: '清蒸武昌鱼',
        ingredients: {
          main: ['武昌鱼', '葱', '姜'],
          secondary: [],
          seasoning: ['生抽', '料酒']
        }
      }
    }
  ];

  const shoppingList = mealOptimizer.generateShoppingList(testDishes);
  console.log('主要食材：');
  shoppingList.mainIngredients.forEach(item => {
    console.log(`  ${item.name}: ${item.amount}份`);
  });
  console.log('特殊调料：', shoppingList.specialSeasonings);
}

// 运行所有测试
function runAllTests() {
  console.log('开始运行 diet-plans 算法测试（修复版）...\n');

  testBasicFunctionality();
  testSeasonalScoring();
  testNutritionAnalysis();
  testPreferenceConfirmation();
  testEdgeCases();
  testShoppingList();

  console.log('\n测试完成！');
}

// 如果直接运行此文件，执行测试
if (require.main === module) {
  runAllTests();
}

module.exports = {
  testBasicFunctionality,
  testSeasonalScoring,
  testNutritionAnalysis,
  testPreferenceConfirmation,
  testEdgeCases,
  testShoppingList,
  runAllTests
};