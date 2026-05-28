/**
 * [INPUT]: 依赖 scripts/meal_optimizer_fixed.js 的菜品校验功能
 * [OUTPUT]: 测试菜品名称与原料构成的校验逻辑
 * [POS]: diet-plans 技能的菜品校验测试模块
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

const mealOptimizer = require('../scripts/meal_optimizer_fixed.js');

// 测试用例1：菜品成分校验
function testRecipeValidation() {
    console.log('=== 测试1：菜品成分校验 ===');

    // 测试菜谱数据
    const testRecipes = [
        {
            name: '蒜苔炒肉丝',
            ingredients: {
                main: ['猪里脊肉', '蒜苔'],
                secondary: ['青椒'],
                seasoning: ['生抽', '料酒', '盐']
            }
        },
        {
            name: '粉蒸藕',
            ingredients: {
                main: ['莲藕'],
                secondary: ['糯米粉'],
                seasoning: ['生抽', '老抽', '糖', '盐']
            }
        },
        {
            name: '番茄炒蛋',
            ingredients: {
                main: ['鸡蛋', '番茄'],
                secondary: ['葱'],
                seasoning: ['盐', '糖']
            }
        },
        {
            name: '蒸鱼',
            ingredients: {
                main: ['武昌鱼'],
                secondary: ['葱', '姜'],
                seasoning: ['生抽', '料酒']
            }
        },
        {
            name: '肉末',
            ingredients: {
                main: ['猪肉'],
                secondary: [],
                seasoning: ['生抽', '料酒', '盐']
            }
        }
    ];

    testRecipes.forEach(recipe => {
        console.log(`\n校验菜品：${recipe.name}`);
        const validation = mealOptimizer.validateRecipeComposition(recipe);

        console.log('校验结果：', validation.valid ? '✅ 通过' : '❌ 未通过');

        if (!validation.valid) {
            console.log('问题：');
            validation.issues.forEach(issue => {
                console.log(`  - [${issue.severity}] ${issue.message}`);
            });
        }

        if (validation.suggestions.length > 0) {
            console.log('修复建议：');
            validation.suggestions.forEach(suggestion => {
                console.log(`  - ${suggestion.message}`);
            });
        }
    });
}

// 测试用例2：从菜名提取原料
function testExtractIngredientsFromName() {
    console.log('\n=== 测试2：从菜名提取原料 ===');

    const testNames = [
        '蒜苔炒肉丝',
        '粉蒸藕',
        '番茄炒蛋',
        '清蒸武昌鱼',
        '红烧排骨',
        '凉拌黄瓜'
    ];

    testNames.forEach(name => {
        const ingredients = mealOptimizer.extractIngredientsFromName(name);
        console.log(`"${name}" → 提取的原料：[${ingredients.join(', ')}]`);
    });
}

// 测试用例3：完整校验流程
function testFullValidationProcess() {
    console.log('\n=== 测试3：完整校验流程 ===');

    const testUserPreferences = {
        num_people: 4,
        location: '湖北武汉',
        meal_style: '下饭菜',
        flavor_tags: ['咸鲜', '微辣'],
        dislikes: [],
        favorites: [],
        current_date: '2025-05-28'
    };

    // 使用部分菜谱进行测试
    const testRecipes = [
        {
            name: '蒜苔炒肉丝',
            ingredients: {
                main: ['猪里脊肉', '蒜苔'],
                secondary: ['青椒'],
                seasoning: ['生抽', '料酒', '盐']
            },
            flavor_profile: {
                primary: '咸鲜',
                secondary: ['微辣'],
                texture: '脆嫩'
            },
            cooking_pot: '炒锅',
            key_steps: '肉丝用生抽、料酒腌制；蒜苔先煸炒微皱更香',
            difficulty: '中等'
        },
        {
            name: '蒸鱼',
            ingredients: {
                main: ['武昌鱼'],
                secondary: ['葱', '姜'],
                seasoning: ['生抽', '料酒']
            },
            flavor_profile: {
                primary: '鲜',
                secondary: [],
                texture: '嫩滑'
            },
            cooking_pot: '蒸锅',
            key_steps: '大火蒸8分钟，关火焖2分钟',
            difficulty: '简单'
        }
    ];

    // 模拟匹配结果
    const mockCandidates = testRecipes.map(recipe => ({
        recipe,
        score: 85,
        reasons: ['营养合理', '口味协调']
    }));

    console.log('原始候选菜品数：', mockCandidates.length);

    const validation = mealOptimizer.validateAndRepairRecipes(mockCandidates, testUserPreferences);

    console.log('校验后通过数：', validation.validatedCandidates.length);
    console.log('需要修复数：', validation.repairSuggestions.length);

    if (validation.nextSteps) {
        console.log('下一步操作：', validation.nextSteps.action);
        console.log('建议：', validation.nextSteps.message);
    }

    if (validation.repairSuggestions.length > 0) {
        console.log('\n修复建议详情：');
        validation.repairSuggestions.forEach(suggestion => {
            console.log(`\n菜品：${suggestion.recipeName}`);
            console.log(`原有问题：${suggestion.originalIssues.map(i => i.message).join('; ')}`);
            console.log(`建议修复：${suggestion.suggestedFixes.map(f => f.message).join('; ')}`);
        });
    }
}

// 运行所有测试
function runAllTests() {
    console.log('开始运行菜品校验测试...\n');

    testRecipeValidation();
    testExtractIngredientsFromName();
    testFullValidationProcess();

    console.log('\n测试完成！');
}

// 如果直接运行此文件，执行测试
if (require.main === module) {
    runAllTests();
}

module.exports = {
    testRecipeValidation,
    testExtractIngredientsFromName,
    testFullValidationProcess,
    runAllTests
};