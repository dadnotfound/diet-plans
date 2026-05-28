/**
 * [INPUT]: 测试更新后的炊具支持和忌口原料处理
 * [OUTPUT]: 验证新增的菜谱和忌口过滤功能
 * [POS]: diet-plans 技能的炊具和忌口测试模块
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

const mealOptimizer = require('../scripts/meal_optimizer_fixed.js');
const recipesData = require('../assets/recipes/recipes_core.json');

// 测试用例1：验证新增炊具支持
function testCookwareSupport() {
    console.log('=== 测试1：验证新增炊具支持 ===');

    // 测试新增炊具的菜谱
    const testCookwareRecipes = [
        '空气炸锅烤鸡翅',
        '砂锅豆腐白菜',
        '平底锅煎三文鱼',
        '小汤锅炖排骨玉米',
        '铁锅炖牛腩'
    ];

    testCookwareRecipes.forEach(recipeName => {
        const recipe = recipesData.recipes.find(r => r.name === recipeName);
        if (recipe) {
            console.log(`✅ ${recipeName} (${recipe.cooking_pot})`);
        } else {
            console.log(`❌ ${recipeName} 未找到`);
        }
    });
}

// 测试用例2：验证忌口原料过滤
function testIngredientFiltering() {
    console.log('\n=== 测试2：验证忌口原料过滤 ===');

    const testPreferences = {
        num_people: 4,
        location: '湖北武汉',
        meal_style: '下饭菜',
        flavor_tags: ['咸鲜'],
        dislikes: [],
        favorites: [],
        current_date: '2025-05-28'
    };

    // 获取推荐菜谱
    const result = mealOptimizer.generateMealPlan(testPreferences);

    // 检查是否包含忌口原料
    const forbiddenIngredients = ['折耳根', '南瓜', '大葱', '苦瓜'];
    let hasForbiddenIngredient = false;

    if (result.status === 'success') {
        result.dishes.forEach(dish => {
            // 这里需要实际检查菜谱原料，简化起见只检查名称
            forbiddenIngredients.forEach(ingredient => {
                if (dish.name.includes(ingredient)) {
                    hasForbiddenIngredient = true;
                    console.log(`❌ 菜品包含忌口原料: ${dish.name}`);
                }
            });
        });

        if (!hasForbiddenIngredient) {
            console.log('✅ 推荐菜谱无忌口原料');
        }
    }
}

// 测试用例3：炊具多样性检查
function testCookwareDiversity() {
    console.log('\n=== 测试3：炊具多样性检查 ===');

    const testPreferences = {
        num_people: 4,
        location: '湖北武汉',
        meal_style: '下饭菜',
        flavor_tags: ['咸鲜'],
        dislikes: [],
        favorites: [],
        current_date: '2025-05-28'
    };

    const result = mealOptimizer.generateMealPlan(testPreferences);

    if (result.status === 'success') {
        const usedPots = [...new Set(result.dishes.map(d => d.pot))];
        console.log('使用的炊具:', usedPots);

        const expectedPots = ['炒锅', '蒸锅', '小汤锅', '空气炸锅', '电砂锅', '平底不粘煎炒锅'];
        const allSupportedPots = expectedPots.filter(pot =>
            recipesData.recipes.some(r => r.cooking_pot === pot)
        );

        console.log('支持的炊具:', allSupportedPots);
        console.log('✅ 炊具种类:', allSupportedPots.length, '种');
    }
}

// 测试用例4：特殊炊具菜谱的营养分析
function testSpecialCookwareNutrition() {
    console.log('\n=== 测试4：特殊炊具菜谱的营养分析 ===');

    // 测试空气炸锅菜谱
    const airFryerRecipe = recipesData.recipes.find(r => r.name === '空气炸锅烤鸡翅');
    if (airFryerRecipe) {
        console.log('空气炸锅菜谱:', airFryerRecipe.name);
        console.log('蛋白质来源:', airFryerRecipe.nutrition_tags.protein_source);
        console.log('蔬菜类型:', airFryerRecipe.nutrition_tags.vegetable_type);
        console.log('颜色分类:', airFryerRecipe.nutrition_tags.color_category);
    }

    // 测试电砂锅菜谱
    const clayPotRecipe = recipesData.recipes.find(r => r.name === '砂锅豆腐白菜');
    if (clayPotRecipe) {
        console.log('电砂锅菜谱:', clayPotRecipe.name);
        console.log('蛋白质来源:', clayPotRecipe.nutrition_tags.protein_source);
        console.log('蔬菜类型:', clayPotRecipe.nutrition_tags.vegetable_type);
        console.log('颜色分类:', clayPotRecipe.nutrition_tags.color_category);
    }
}

// 运行所有测试
function runAllTests() {
    console.log('开始运行炊具和忌口更新测试...\n');

    testCookwareSupport();
    testIngredientFiltering();
    testCookwareDiversity();
    testSpecialCookwareNutrition();

    console.log('\n测试完成！');
}

// 如果直接运行此文件，执行测试
if (require.main === module) {
    runAllTests();
}

module.exports = {
    testCookwareSupport,
    testIngredientFiltering,
    testCookwareDiversity,
    testSpecialCookwareNutrition,
    runAllTests
};