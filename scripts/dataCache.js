/**
 * 数据缓存模块
 *
 * [INPUT]: 依赖 assets/recipes/recipes_core.json 和 assets/ingredients/seasonal_vegetables.json
 * [OUTPUT]: 对外提供数据加载、缓存管理、降级策略
 * [POS]: diet-plans 的数据访问层，提供性能优化和容错机制
 * [PROTOCOL]: 变更时更新此文件，然后检查使用缓存的代码
 */

let cachedData = null;
let lastLoadTime = null;
const CACHE_TTL = 300000; // 5分钟缓存有效期（可从config读取）

/**
 * 获取加载数据
 * @returns {Object} 包含所有数据对象的缓存对象
 */
module.exports.loadData = function() {
    // 如果缓存存在且未过期，直接返回缓存
    if (cachedData && Date.now() - lastLoadTime < CACHE_TTL) {
        console.log('✅ 使用缓存数据');
        return cachedData;
    }

    console.log('🔄 首次加载或缓存过期，重新加载数据');

    try {
        // 加载数据文件
        const data = {
            seasonalVegetables: require('../assets/ingredients/seasonal_vegetables.json'),
            recipesData: require('../assets/recipes/recipes_core.json'),
            templates: {
                mealAnalysis: require('../assets/templates/meal_analysis.json'),
                shoppingList: require('../assets/templates/shopping_list.json')
            }
        };

        // 验证数据完整性
        this.validateData(data);

        // 更新缓存
        cachedData = data;
        lastLoadTime = Date.now();
        console.log('✅ 数据加载成功，已缓存');

        return data;
    } catch (error) {
        console.warn('⚠️ 数据加载失败，使用降级模式:', error.message);
        return this.getFallbackData();
    }
};

/**
 * 验证数据完整性
 * @param {Object} data 要验证的数据对象
 * @throws {Error} 数据验证失败时抛出错误
 */
module.exports.validateData = function(data) {
    const errors = [];

    // 验证菜谱数据
    if (!data.recipesData || !data.recipesData.recipes) {
        errors.push('菜谱数据格式错误：缺少 recipes.recipes 数组');
    } else if (data.recipesData.recipes.length === 0) {
        errors.push('菜谱数据为空：recipes.recipes 数组为空');
    } else {
        // 验证每个菜谱的基本结构
        data.recipesData.recipes.forEach((recipe, index) => {
            if (!recipe.id || !recipe.name) {
                errors.push(`菜谱 #${index} 缺少必要字段（id或name）`);
            }
        });
    }

    // 验证时令蔬菜数据
    if (!data.seasonalVegetables || typeof data.seasonalVegetables !== 'object') {
        errors.push('时令蔬菜数据格式错误：必须是对象');
    }

    // 验证模板数据
    if (!data.templates || !data.templates.mealAnalysis || !data.templates.shoppingList) {
        errors.push('模板数据缺失：缺少必要的模板文件');
    }

    if (errors.length > 0) {
        throw new Error(`数据验证失败:\n${errors.join('\n')}`);
    }
};

/**
 * 获取降级数据（当数据加载失败时使用）
 * @returns {Object} 降级数据对象
 */
module.exports.getFallbackData = function() {
    console.log('🚨 使用降级数据模式');

    return {
        seasonalVegetables: {},  // 空对象，时令评分将返回默认值

        recipesData: {
            recipes: [
                // 内置3道最简单的菜谱作为降级选项
                {
                    id: 'fallback_001',
                    name: '番茄炒蛋',
                    cuisine: '家常菜',
                    meal_style: ['下饭菜'],
                    flavor_profile: {
                        primary: '咸鲜',
                        secondary: ['酸甜'],
                        texture: '嫩滑'
                    },
                    ingredients: {
                        main: ['番茄', '鸡蛋'],
                        secondary: [],
                        seasoning: ['盐', '糖', '油']
                    },
                    nutrition_tags: {
                        protein_source: '鸡蛋',
                        vegetable_type: '果菜类'
                    },
                    cooking_pot: '炒锅',
                    key_steps: '鸡蛋先炒散，番茄出汁后倒入翻炒',
                    difficulty: '简单'
                },
                {
                    id: 'fallback_002',
                    name: '清炒时蔬',
                    cuisine: '家常菜',
                    meal_style: ['下饭菜', '清淡'],
                    flavor_profile: {
                        primary: '清淡',
                        secondary: ['鲜香'],
                        texture: '爽脆'
                    },
                    ingredients: {
                        main: ['青菜'],
                        secondary: ['蒜'],
                        seasoning: ['盐', '油']
                    },
                    nutrition_tags: {
                        protein_source: '植物蛋白',
                        vegetable_type: '叶菜类'
                    },
                    cooking_pot: '炒锅',
                    key_steps: '大火快炒，保持蔬菜翠绿',
                    difficulty: '简单'
                },
                {
                    id: 'fallback_003',
                    name: '紫菜蛋花汤',
                    cuisine: '家常菜',
                    meal_style: ['清淡', '汤品'],
                    flavor_profile: {
                        primary: '清淡',
                        secondary: ['鲜'],
                        texture: '滑嫩'
                    },
                    ingredients: {
                        main: ['鸡蛋', '紫菜'],
                        secondary: ['虾皮'],
                        seasoning: ['盐', '香油']
                    },
                    nutrition_tags: {
                        protein_source: '鸡蛋、虾皮',
                        vegetable_type: '海藻类'
                    },
                    cooking_pot: '小汤锅',
                    key_steps: '水开后淋入蛋液，形成蛋花',
                    difficulty: '简单'
                }
            ]
        },

        templates: {
            mealAnalysis: {
                protein_sources: [],
                vegetable_variety: [],
                macro_structure: '临时方案',
                dietary_assessment: '降级模式推荐'
            },
            shoppingList: {
                main_ingredients: [],
                special_seasonings: []
            }
        }
    };
};

/**
 * 清除缓存
 * @param {boolean} force 是否强制清除（忽略TTL）
 */
module.exports.clearCache = function(force = false) {
    if (force || Date.now() - lastLoadTime >= CACHE_TTL) {
        cachedData = null;
        lastLoadTime = null;
        console.log('🗑️ 缓存已清除');
    } else {
        console.log('⏰ 缓存未过期，不清除');
    }
};

/**
 * 获取缓存状态
 * @returns {Object} 缓存状态信息
 */
module.exports.getCacheStatus = function() {
    return {
        isCached: cachedData !== null,
        lastLoadTime: lastLoadTime,
        cacheAge: lastLoadTime ? Date.now() - lastLoadTime : null,
        cacheExpired: cachedData && Date.now() - lastLoadTime >= CACHE_TTL,
        cacheSize: cachedData ? JSON.stringify(cachedData).length : 0
    };
};