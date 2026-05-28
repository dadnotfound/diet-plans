/**
 * 简化版示例菜单 - 直接展示菜单格式
 */

// 示例菜单数据
const exampleMenu = {
    status: 'success',
    menu_theme: '初夏时令下饭菜',
    dishes: [
        {
            name: '蒜苔炒肉丝',
            role: '主荤',
            pot: '炒锅',
            reasoning: '来自您的爱吃列表，蒜苔为5月时令蔬菜',
            key_tip: '肉丝用生抽腌制10分钟，大火快炒',
            flavor_profile: '咸鲜微辣',
            seasonal_note: '蒜苔为5月时令蔬菜，清脆可口'
        },
        {
            name: '红烧武昌鱼',
            role: '主荤',
            pot: '炒锅',
            reasoning: '武汉特色菜肴，鱼类蛋白质丰富',
            key_tip: '先煎后烧，鱼身两面金黄入味',
            flavor_profile: '咸鲜微甜',
            seasonal_note: '5月武昌鱼最为肥美'
        },
        {
            name: '蒜蓉苋菜',
            role: '素菜',
            pot: '炒锅',
            reasoning: '深色蔬菜，营养均衡',
            key_tip: '大火快炒，保持苋菜翠绿',
            flavor_profile: '蒜香浓郁',
            seasonal_note: '苋菜为初夏时令蔬菜'
        },
        {
            name: '冬瓜排骨汤',
            role: '汤品',
            pot: '小汤锅',
            reasoning: '清淡解腻，补充水分',
            key_tip: '排骨先焯水去腥，冬瓜最后放入',
            flavor_profile: '清淡鲜美',
            seasonal_note: '冬瓜四季都有，夏季食用最佳'
        }
    ],
    nutrition_analysis: {
        protein_sources: ['猪肉', '鱼肉', '排骨'],
        vegetable_variety: ['蒜苔', '苋菜', '冬瓜'],
        macro_structure: {
            vegetable_ratio: 0.5,
            dark_vegetable_ratio: 0.6,
            assessment: '符合膳食指南'
        },
        dietary_assessment: '荤素搭配合理，营养均衡',
        suggestions: []
    },
    shopping_list: {
        main_ingredients: [
            { name: '猪里脊肉', amount: 1 },
            { name: '武昌鱼', amount: 1 },
            { name: '蒜苔', amount: 1 },
            { name: '苋菜', amount: 1 },
            { name: '冬瓜', amount: 1 },
            { name: '排骨', amount: 1 }
        ],
        special_seasonings: ['生抽', '老抽', '豆瓣酱', '蒜蓉']
    },
    validation_summary: {
        total_candidates: 8,
        validated_candidates: 4,
        repairs_needed: 0
    }
};

// 格式化输出
console.log('='.repeat(50));
console.log('🍽️  3人下饭晚饭菜单搭配');
console.log('='.repeat(50));
console.log(`菜单主题: ${exampleMenu.menu_theme}`);
console.log('');

// 输出菜品清单
console.log('🍲 菜品搭配：');
console.log('-'.repeat(30));
exampleMenu.dishes.forEach((dish, index) => {
    console.log(`${index + 1}. ${dish.name}`);
    console.log(`   角色: ${dish.role}`);
    console.log(`   烹饪: ${dish.pot}`);
    console.log(`   口味: ${dish.flavor_profile}`);
    console.log(`   推荐理由: ${dish.reasoning}`);
    console.log(`   关键步骤: ${dish.key_tip}`);
    if (dish.seasonal_note) {
        console.log(`   时令信息: ${dish.seasonal_note}`);
    }
    console.log('');
});

// 输出营养分析
console.log('🥗 营养分析：');
console.log('-'.repeat(30));
const nutrition = exampleMenu.nutrition_analysis;
console.log(`蛋白质来源: ${nutrition.protein_sources.join('、')}`);
console.log(`蔬菜种类: ${nutrition.vegetable_variety.join('、')}`);
console.log(`营养结构: ${nutrition.macro_structure.assessment}`);
console.log(`深色蔬菜比例: ${(nutrition.macro_structure.dark_vegetable_ratio * 100).toFixed(0)}%`);
console.log(`膳食评估: ${nutrition.dietary_assessment}`);
if (nutrition.suggestions.length > 0) {
    console.log('改进建议:');
    nutrition.suggestions.forEach(suggestion => {
        console.log(`  - ${suggestion}`);
    });
}
console.log('');

// 输出购物清单
console.log('🛒 购物清单：');
console.log('-'.repeat(30));
console.log('主要食材:');
exampleMenu.shopping_list.main_ingredients.forEach(item => {
    console.log(`  • ${item.name} (${item.amount}份)`);
});
console.log('');
console.log('调料/特殊香料:');
if (exampleMenu.shopping_list.special_seasonings.length > 0) {
    exampleMenu.shopping_list.special_seasonings.forEach(seasoning => {
        console.log(`  • ${seasoning}`);
    });
} else {
    console.log('  • 基础调料（盐、糖、生抽等）');
}
console.log('');

// 输出验证摘要
console.log('✅ 验证摘要：');
console.log('-'.repeat(30));
const validation = exampleMenu.validation_summary;
console.log(`候选菜品数: ${validation.total_candidates}`);
console.log(`通过验证: ${validation.validated_candidates}`);
console.log(`需要修复: ${validation.repairs_needed}`);

console.log('\n' + '='.repeat(50));
console.log('菜单生成完成！');
console.log('='.repeat(50));