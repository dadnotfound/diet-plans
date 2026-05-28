/**
 * [INPUT]: 依赖 assets/recipes/recipes_core.json 和 assets/ingredients/seasonal_vegetables.json 的菜谱和时令数据
 * [OUTPUT]: 对外提供菜谱匹配、营养分析、时令评分等核心功能
 * [POS]: diet-plans 技能的核心算法模块，处理所有逻辑计算
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

// 加载配置文件
const config = require('./config.js');

// 延迟加载其他模块，避免循环依赖
let dataCache = null;
let errorHandler = null;
let validator = null;
let preferenceHelper = null;
let preferenceLearner = null;
let diversityController = null;

// 懒加载函数
const getData = () => {
    if (!dataCache) {
        dataCache = require('./dataCache.js');
    }
    return dataCache.loadData();
};

const getErrorHandler = () => {
    if (!errorHandler) {
        errorHandler = require('./errorHandler.js');
    }
    return errorHandler;
};

const getValidator = () => {
    if (!validator) {
        validator = require('./validator.js');
    }
    return validator;
};

const getPreferenceHelper = () => {
    if (!preferenceHelper) {
        preferenceHelper = require('./preferenceHelper.js');
    }
    return preferenceHelper;
};

const getPreferenceLearner = () => {
    if (!preferenceLearner) {
        preferenceLearner = require('./preferenceLearner.js');
    }
    return preferenceLearner.getInstance();
};

const getDiversityController = () => {
    if (!diversityController) {
        diversityController = require('./diversityController.js');
    }
    return diversityController.getInstance();
};

// 加载数据
const data = getData();
const seasonalVegetables = data.seasonalVegetables;
const recipes = data.recipesData.recipes;

// 1. 时令评分算法
function calculateSeasonalScore(ingredient, currentDate) {
    const seasonalData = seasonalVegetables[ingredient];
    if (!seasonalData) {
        return 0.5; // 无时令数据，默认分数
    }

    const currentMonth = currentDate.getMonth() + 1; // 1-12

    // 检查是否在最佳时令期
    if (seasonalData.optimal_months.includes(currentMonth)) {
        return 1.0; // 最佳时令期
    }

    // 检查是否在过渡期（前后各1个月）
    const bufferMonths = 1;
    const inTransitionSeason = seasonalData.optimal_months.some(month => {
        const diff = Math.abs(month - currentMonth);
        return diff <= bufferMonths;
    });

    if (inTransitionSeason) {
        return 0.7; // 过渡期
    }

    // 非时令期
    return 0.3;
}

// 2. 菜品成分校验
function validateRecipeComposition(recipe) {
    const issues = [];

    // 检查1: 名称直观性验证
    const nameIngredients = extractIngredientsFromName(recipe.name);
    const recipeIngredients = [...recipe.ingredients.main, ...recipe.ingredients.secondary];

    // 验证主要原料是否在名称中体现
    const mainIngredientInName = recipe.ingredients.main.some(ing =>
        nameIngredients.some(nameIng => ing.includes(nameIng) || nameIng.includes(ing))
    );

    if (!mainIngredientInName && recipe.ingredients.main.length > 0) {
        issues.push({
            type: 'name_mismatch',
            message: `菜品名称"${recipe.name}"未体现主要原料"${recipe.ingredients.main[0]}"`,
            severity: 'medium'
        });
    }

    // 检查2: 烹饪手法验证
    const cookingMethods = ['炒', '蒸', '煮', '炸', '烤', '炖', '煎', '拌', '炝', '腌', '卤'];
    const hasCookingMethod = cookingMethods.some(method => recipe.name.includes(method));

    if (!hasCookingMethod) {
        issues.push({
            type: 'missing_cooking_method',
            message: `菜品名称"${recipe.name}"未体现烹饪手法`,
            severity: 'low'
        });
    }

    // 检查3: 成分一致性验证
    const missingIngredients = recipeIngredients.filter(ing =>
        ing !== '调料' && !nameIngredients.some(nameIng =>
            ing.includes(nameIng) || nameIng.includes(ing)
        )
    );

    if (missingIngredients.length > 0) {
        issues.push({
            type: 'ingredient_not_in_name',
            message: `原料${missingIngredients.join('、')}未在名称中体现`,
            severity: 'low'
        });
    }

    return {
        valid: issues.filter(issue => issue.severity === 'medium').length === 0,
        issues: issues,
        suggestions: issues.map(issue => ({
            action: issue.type === 'name_mismatch' ? 'rename_recipe' : 'update_name',
            message: `建议：${issue.message.replace('未体现', '建议在名称中包含')}`
        }))
    };
}

// 从菜名中提取原料关键词
function extractIngredientsFromName(recipeName) {
    const ingredientKeywords = [
        '猪肉', '牛肉', '羊肉', '鸡肉', '鸭肉', '鱼肉', '虾', '蟹', '蛋',
        '豆腐', '白菜', '菠菜', '油麦菜', '生菜', '芹菜', '蒜苔', '藕',
        '土豆', '萝卜', '胡萝卜', '番茄', '茄子', '青椒', '黄瓜', '冬瓜',
        '丝瓜', '南瓜', '苦瓜', '豆角', '扁豆', '香菇', '木耳', '粉条'
    ];

    return ingredientKeywords.filter(keyword => recipeName.includes(keyword));
}

// 3. 计算菜谱时令评分
function calculateSeasonalScoreForRecipe(recipe, currentDate) {
    let totalScore = 0;
    let ingredientCount = 0;

    // 计算所有食材的平均时令评分
    recipe.ingredients.main.forEach(ingredient => {
        if (ingredient !== '调料') {
            const score = calculateSeasonalScore(ingredient, currentDate);
            totalScore += score;
            ingredientCount++;
        }
    });

    recipe.ingredients.secondary.forEach(ingredient => {
        if (ingredient !== '调料') {
            const score = calculateSeasonalScore(ingredient, currentDate);
            totalScore += score;
            ingredientCount++;
        }
    });

    return ingredientCount > 0 ? totalScore / ingredientCount : 0.5;
}

// 3. 计算营养合理性评分
function calculateNutritionScore(recipe, preferences) {
    let score = 50; // 基础分

    // 检查蛋白质多样性
    if (hasProteinVariety(recipe)) {
        score += 20;
    }

    // 检查蔬菜多样性
    if (hasVegetableVariety(recipe)) {
        score += 15;
    }

    // 检查深色蔬菜比例
    if (hasDarkVegetables(recipe)) {
        score += 15;
    }

    return Math.min(100, score);
}

// 4. 检查蛋白质多样性
function hasProteinVariety(recipe) {
    const proteinSources = new Set();
    recipe.ingredients.main.forEach(ingredient => {
        if (ingredient === '猪肉' || ingredient === '牛肉' || ingredient === '羊肉' ||
            ingredient === '鸡肉' || ingredient === '鸭肉' || ingredient === '鱼肉' ||
            ingredient === '虾仁' || ingredient === '鸡蛋' || ingredient === '豆腐') {
            proteinSources.add(ingredient);
        }
    });
    return proteinSources.size >= 2;
}

// 5. 检查蔬菜多样性
function hasVegetableVariety(recipe) {
    const vegetableTypes = new Set();
    recipe.ingredients.main.forEach(ingredient => {
        if (ingredient.includes('菜') || ingredient.includes('藕') || ingredient.includes('笋') ||
            ingredient.includes('瓜') || ingredient.includes('茄') || ingredient.includes('椒') ||
            ingredient.includes('菇') || ingredient.includes('豆') || ingredient.includes('苋') ||
            ingredient.includes('苔') || ingredient.includes('茼') || ingredient.includes('空')) {
            vegetableTypes.add(ingredient);
        }
    });
    return vegetableTypes.size >= 1;
}

// 6. 检查深色蔬菜
function hasDarkVegetables(recipe) {
    let darkVegetableCount = 0;
    let totalVegetableCount = 0;

    recipe.ingredients.main.forEach(ingredient => {
        if (ingredient.includes('菜') || ingredient.includes('苋') || ingredient.includes('苔') ||
            ingredient.includes('茄') || ingredient.includes('椒') || ingredient.includes('菇')) {
            totalVegetableCount++;
            // 检查是否为深色蔬菜
            if (seasonalVegetables[ingredient] &&
                seasonalVegetables[ingredient].color_category === '深色蔬菜') {
                darkVegetableCount++;
            }
        }
    });

    return totalVegetableCount > 0 && darkVegetableCount / totalVegetableCount >= 0.5;
}

// 7. 计算口味协调性评分
function calculateFlavorScore(recipe, preferences) {
    let score = 70; // 基础分

    // 检查味型是否在偏好范围内
    if (preferences.flavor_tags) {
        const flavorMatch = recipe.flavor_profile.secondary &&
            preferences.flavor_tags.some(flavor =>
                recipe.flavor_profile.secondary.includes(flavor));
        if (flavorMatch) {
            score += 20;
        }
    }

    // 检查口感丰富度
    if (hasTextureComplement(recipe)) {
        score += 10;
    }

    return Math.min(100, score);
}

// 8. 检查口感互补
function hasTextureComplement(recipe) {
    const textures = new Set();
    if (recipe.flavor_profile.texture) {
        textures.add(recipe.flavor_profile.texture);
    }
    return textures.size >= 1;
}

// 9. 计算用户偏好评分
function calculatePreferenceScore(recipe, preferences) {
    let score = 50; // 基础分

    // 检查是否在favorites列表中
    if (preferences.favorites) {
        const isFavorite = preferences.favorites.some(fav =>
            fav.item_value === recipe.name && fav.confirmed);
        if (isFavorite) {
            score += 50;
        }
    }

    // 检查是否有冲突的dislikes
    if (preferences.dislikes) {
        const hasConflict = preferences.dislikes.some(dislike =>
            dislike.confirmed && checkRecipeConflict(recipe, dislike));
        if (!hasConflict) {
            score += 50;
        }
    }

    // 检查内置忌口原料
    const hasBuiltInConflict = config.defaults.dislikedIngredients.some(ingredient =>
        recipe.ingredients.main.includes(ingredient) ||
        recipe.ingredients.secondary.includes(ingredient));
    if (!hasBuiltInConflict) {
        score += 30;
    }

    return Math.min(100, score);
}

// 10. 检查菜谱冲突
function checkRecipeConflict(recipe, dislike) {
    // 检查是否冲突的菜品
    if (dislike.item_type === 'dish' && dislike.item_value === recipe.name) {
        return true;
    }

    // 检查是否包含冲突的食材
    if (dislike.item_type === 'ingredient') {
        const allIngredients = [...recipe.ingredients.main, ...recipe.ingredients.secondary];
        return allIngredients.some(ingredient => ingredient === dislike.item_value);
    }

    // 检查是否冲突的口味
    if (dislike.item_type === 'flavor') {
        if (dislike.item_value === recipe.flavor_profile.primary) {
            return true;
        }
        if (recipe.flavor_profile.secondary &&
            recipe.flavor_profile.secondary.includes(dislike.item_value)) {
            return true;
        }
    }

    return false;
}

// 11. 主要菜谱匹配函数
function matchRecipes(userPreferences) {
    const candidates = [];
    const currentDate = new Date(userPreferences.current_date);

    for (const recipe of recipes) {
        let score = 0;
        const reasons = [];

        // 1. 营养合理性评分
        const nutritionScore = calculateNutritionScore(recipe, userPreferences);
        score += nutritionScore * config.weights.nutrition;

        // 2. 口味协调性评分
        const flavorScore = calculateFlavorScore(recipe, userPreferences);
        score += flavorScore * config.weights.flavor;

        // 3. 时令优先性评分
        const seasonalScore = calculateSeasonalScoreForRecipe(recipe, currentDate);
        score += seasonalScore * config.weights.seasonal;

        // 4. 用户偏好评分
        const preferenceScore = calculatePreferenceScore(recipe, userPreferences);
        score += preferenceScore * config.weights.preference;

        // 过滤线：总分必须超过最低分
        if (score >= config.thresholds.minimumScore) {
            candidates.push({
                recipe,
                score: Math.round(score),
                reasons
            });
        }
    }

    // 按分数排序，返回前N个候选
    return candidates.sort((a, b) => b.score - a.score).slice(0, config.performance.maxCandidates);
}

// 13. 菜谱校验与修复函数
function validateAndRepairRecipes(candidates, userPreferences) {
    const validatedCandidates = [];
    const repairSuggestions = [];

    for (const candidate of candidates) {
        const recipe = candidate.recipe;

        // 1. 成分校验
        const validation = validateRecipeComposition(recipe);

        if (!validation.valid) {
            // 记录修复建议
            repairSuggestions.push({
                recipeName: recipe.name,
                originalIssues: validation.issues,
                suggestedFixes: validation.suggestions,
                score: candidate.score
            });
            continue;
        }

        // 2. 营养合理性校验
        const nutritionScore = calculateNutritionScore(recipe, userPreferences);
        if (nutritionScore < 40) {
            repairSuggestions.push({
                recipeName: recipe.name,
                originalIssues: [{
                    type: 'nutrition_poor',
                    message: `营养评分较低(${nutritionScore}分)`,
                    severity: 'medium'
                }],
                suggestedFixes: [{
                    action: 'enhance_nutrition',
                    message: '建议增加蔬菜或蛋白质来源多样性'
                }],
                score: candidate.score
            });
            continue;
        }

        // 3. 原料构成合理性检查
        const compositionIssue = checkIngredientComposition(recipe);
        if (compositionIssue) {
            repairSuggestions.push({
                recipeName: recipe.name,
                originalIssues: [compositionIssue],
                suggestedFixes: [{
                    action: 'adjust_ingredients',
                    message: compositionIssue.message
                }],
                score: candidate.score
            });
            continue;
        }

        // 全部通过校验，添加到候选列表
        validatedCandidates.push({
            ...candidate,
            validationPassed: true
        });
    }

    return {
        validatedCandidates,
        repairSuggestions,
        nextSteps: generateNextSteps(repairSuggestions)
    };
}

// 检查原料构成合理性
function checkIngredientComposition(recipe) {
    // 检查是否有足够的配菜（非主料占比应合理）
    const mainCount = recipe.ingredients.main.length;
    const secondaryCount = recipe.ingredients.secondary.length;

    if (mainCount === 0) {
        return {
            type: 'no_main_ingredient',
            message: '缺少主要原料',
            severity: 'high'
        };
    }

    if (mainCount === 1 && secondaryCount === 0) {
        return {
            type: 'missing_side_ingredient',
            message: '建议增加配菜以丰富口感和营养',
            severity: 'medium'
        };
    }

    // 检查调味料是否合理
    const seasonings = recipe.ingredients.seasoning || [];
    if (seasonings.length === 0) {
        return {
            type: 'missing_seasoning',
            message: '缺少必要的调味料',
            severity: 'low'
        };
    }

    return null;
}

// 生成下一步操作建议
function generateNextSteps(repairSuggestions) {
    if (repairSuggestions.length === 0) {
        return { action: 'proceed', message: '所有校验通过，可继续匹配' };
    }

    // 按严重程度排序
    const highIssues = repairSuggestions.filter(s =>
        s.originalIssues.some(issue => issue.severity === 'high')
    );

    if (highIssues.length > 0) {
        return {
            action: 'repair_required',
            message: `发现${highIssues.length}个严重问题，需要优先修复`,
            priorityRecipes: highIssues.map(s => s.recipeName)
        };
    }

    // 中等问题
    const mediumIssues = repairSuggestions.filter(s =>
        s.originalIssues.some(issue => issue.severity === 'medium')
    );

    if (mediumIssues.length > 0) {
        return {
            action: 'repair_optional',
            message: `发现${mediumIssues.length}个中等问题，建议修复后继续`,
            priorityRecipes: mediumIssues.map(s => s.recipeName)
        };
    }

    return {
        action: 'proceed_with_warnings',
        message: '只有轻微问题，可继续匹配'
    };
}

// 14. 营养分析函数
function analyzeNutrition(dishes) {
    const analysis = {
        proteinSources: [],
        vegetableVariety: [],
        macroStructure: {},
        dietaryAssessment: '',
        suggestions: []
    };

    // 收集数据
    const proteinSources = new Set();
    const vegetableTypes = new Set();
    const darkVegetables = new Set();
    const allIngredients = [];
    const vegetableIngredients = [];

    dishes.forEach(dish => {
        const allDishIngredients = [...dish.recipe.ingredients.main, ...dish.recipe.ingredients.secondary];
        allDishIngredients.forEach(ingredient => {
            allIngredients.push(ingredient);

            // 蛋白质来源
            if (ingredient.includes('肉') || ingredient.includes('鱼') || ingredient.includes('虾') ||
                ingredient.includes('蛋') || ingredient.includes('豆腐')) {
                proteinSources.add(ingredient);
            }

            // 蔬菜类
            if (ingredient.includes('菜') || ingredient.includes('藕') || ingredient.includes('笋') ||
                ingredient.includes('瓜') || ingredient.includes('茄') || ingredient.includes('椒') ||
                ingredient.includes('菇') || ingredient.includes('豆') || ingredient.includes('苋') ||
                ingredient.includes('苔') || ingredient.includes('茼') || ingredient.includes('空')) {
                vegetableIngredients.push(ingredient);
                vegetableTypes.add(ingredient);

                // 深色蔬菜
                if (seasonalVegetables[ingredient] &&
                    seasonalVegetables[ingredient].color_category === '深色蔬菜') {
                    darkVegetables.add(ingredient);
                }
            }
        });
    });

    // 分析结果
    analysis.proteinSources = Array.from(proteinSources);
    analysis.vegetableVariety = Array.from(vegetableTypes);
    analysis.macroStructure = {
        vegetableRatio: vegetableIngredients.length / allIngredients.length,
        darkVegetableRatio: darkVegetables.size / vegetableIngredients.length,
        assessment: vegetableIngredients.length / allIngredients.length >= 0.5 &&
                   darkVegetables.size / vegetableIngredients.length >= 0.5
                   ? '符合膳食指南' : '需调整'
    };

    // 生成建议
    if (analysis.proteinSources.length < 2) {
        analysis.suggestions.push("建议增加蛋白质来源多样性");
    }

    if (analysis.macroStructure.darkVegetableRatio < 0.5) {
        analysis.suggestions.push("建议增加深色蔬菜比例");
    }

    return analysis;
}

// 13. 购物清单生成函数
function generateShoppingList(selectedDishes) {
    const mainIngredients = new Map();
    const specialSeasonings = new Map();

    // 收集主要食材
    selectedDishes.forEach(dish => {
        const allIngredients = [...dish.recipe.ingredients.main, ...dish.recipe.ingredients.secondary];

        allIngredients.forEach(ingredient => {
            // 判断是否为主要食材
            if (!['调料'].includes(ingredient) && ingredient.length > 1) {
                if (mainIngredients.has(ingredient)) {
                    mainIngredients.set(ingredient, mainIngredients.get(ingredient) + 1);
                } else {
                    mainIngredients.set(ingredient, 1);
                }
            }
        });

        // 收集调料
        dish.recipe.ingredients.seasoning.forEach(seasoning => {
            if (specialSeasonings.has(seasoning)) {
                specialSeasonings.set(seasoning, specialSeasonings.get(seasoning) + 1);
            } else {
                specialSeasonings.set(seasoning, 1);
            }
        });
    });

    // 过滤出现至少2次的调料
    const filteredSeasonings = Array.from(specialSeasonings.entries())
        .filter(([name, count]) => count >= 2);

    return {
        mainIngredients: Array.from(mainIngredients.entries())
            .map(([name, amount]) => ({ name, amount })),
        specialSeasonings: filteredSeasonings.map(([name]) => name)
    };
}

// 14. 偏好确认处理函数 - 简化版本，不再反复确认喜欢/不喜欢的菜品
function handlePreferenceConfirmation(userPreferences) {
    // 设置默认值（只在第一次使用时设置，之后不再询问）
    const preferences = { ...userPreferences };

    // 默认用餐地点设置为武汉
    if (!preferences.location) {
        preferences.location = '湖北武汉';
    }

    // 默认饮食风格设置为下饭
    if (!preferences.meal_style) {
        preferences.meal_style = '下饭菜';
    }

    // 如果没有提供日期，使用当前日期
    if (!preferences.current_date) {
        preferences.current_date = new Date().toISOString().split('T')[0];
    }

    // 自动确认所有不喜欢项（简化用户交互）
    if (preferences.dislikes) {
        preferences.dislikes = preferences.dislikes.map(dislike => ({
            ...dislike,
            confirmed: true
        }));
    }

    // 自动确认所有喜欢项（简化用户交互）
    if (preferences.favorites) {
        preferences.favorites = preferences.favorites.map(favorite => ({
            ...favorite,
            confirmed: true
        }));
    }

    return {
        status: 'confirmed',
        preferences: preferences
    };
}

// 16. 主要菜谱匹配函数
function matchRecipes(userPreferences) {
    const candidates = [];
    const currentDate = new Date(userPreferences.current_date);

    for (const recipe of recipes) {
        let score = 0;
        const reasons = [];

        // 1. 营养合理性评分
        const nutritionScore = calculateNutritionScore(recipe, userPreferences);
        score += nutritionScore * config.weights.nutrition;

        // 2. 口味协调性评分
        const flavorScore = calculateFlavorScore(recipe, userPreferences);
        score += flavorScore * config.weights.flavor;

        // 3. 时令优先性评分
        const seasonalScore = calculateSeasonalScoreForRecipe(recipe, currentDate);
        score += seasonalScore * config.weights.seasonal;

        // 4. 用户偏好评分
        const preferenceScore = calculatePreferenceScore(recipe, userPreferences);
        score += preferenceScore * config.weights.preference;

        // 过滤线：总分必须超过最低分
        if (score >= config.thresholds.minimumScore) {
            candidates.push({
                recipe,
                score: Math.round(score),
                reasons
            });
        }
    }

    // 按分数排序，返回前N个候选
    return candidates.sort((a, b) => b.score - a.score).slice(0, config.performance.maxCandidates * 2); // 返回更多候选以便校验
}

// 17. 主函数：生成菜单搭配
function generateMealPlan(userPreferences) {
    // 输入验证
    const validation = getValidator().validateUserPreferences(userPreferences);
    if (!validation.valid) {
        return getErrorHandler().createErrorResponse(
            '输入参数不正确',
            'INVALID_PREFERENCES',
            { validationErrors: validation.errors }
        );
    }

    // 应用智能默认值
    const preferences = getPreferenceHelper().applyDefaults(userPreferences);

    // 获取学习器和多样性控制器实例
    const learner = getPreferenceLearner();
    const diversityController = getDiversityController();

    // 记录交互（如果是实际用户选择）
    if (preferences.record_interaction) {
        learner.recordInteraction(preferences, {
            dishes: [], // 将在选择后记录
            menu_theme: `生成的${preferences.num_people}人菜单`
        });
    }

    // 处理偏好确认
    const confirmationResult = handlePreferenceConfirmation(preferences);
    if (confirmationResult.status === 'confirmation_needed') {
        return confirmationResult;
    }

    // 匹配菜谱
    const matchedRecipes = matchRecipes(userPreferences);

    if (matchedRecipes.length === 0) {
        return {
            status: 'error',
            message: '没有找到符合您偏好的菜谱，请调整偏好条件'
        };
    }

    // 第一步：菜品成分校验
    console.log('开始菜品成分校验...');
    const validationResult = validateAndRepairRecipes(matchedRecipes, userPreferences);

    if (validationResult.repairSuggestions.length > 0) {
        // 返回校验结果和修复建议
        return {
            status: 'validation_results',
            message: '菜品校验完成，发现需要修复的问题',
            repairSuggestions: validationResult.repairSuggestions,
            nextSteps: validationResult.nextSteps,
            originalCandidates: matchedRecipes.length,
            validatedCount: validationResult.validatedCandidates.length,
            validationPassed: validationResult.validatedCandidates.length > 0
        };
    }

    // 第二步：优化菜品组合（基于已校验的菜品）
    const optimizedDishes = optimizeMenu(validationResult.validatedCandidates, userPreferences);

    if (optimizedDishes.length === 0) {
        return {
            status: 'error',
            message: '没有找到经过校验的菜品组合，请调整偏好条件'
        };
    }

    // 第三步：生成分析结果
    const nutritionAnalysis = analyzeNutrition(optimizedDishes);

    // 第四步：生成购物清单
    const shoppingList = generateShoppingList(optimizedDishes);

    // 第五步：生成菜单主题
    const menuTheme = generateMenuTheme(optimizedDishes, preferences);

    // 添加推荐到多样性控制器
    optimizedDishes.forEach(dish => {
        diversityController.addDish({
            name: dish.recipe.name,
            role: getDishRole(dish.recipe),
            pot: dish.recipe.cooking_pot
        });
    });

    // 生成多样性报告
    const diversityReport = diversityController.generateDiversityReport(optimizedDishes.map(dish => ({
        name: dish.recipe.name,
        role: getDishRole(dish.recipe),
        pot: dish.recipe.cooking_pot
    })));

    return {
        status: 'success',
        menu_theme: menuTheme,
        dishes: optimizedDishes.map(dish => ({
            name: dish.recipe.name,
            role: getDishRole(dish.recipe),
            pot: dish.recipe.cooking_pot,
            reasoning: dish.reasons.join('，') || '符合您的偏好需求',
            key_tip: dish.recipe.key_steps,
            flavor_profile: `${dish.recipe.flavor_profile.primary}${dish.recipe.flavor_profile.secondary ? '微' + dish.recipe.flavor_profile.secondary[0] : ''}`,
            seasonal_note: getSeasonalNote(dish.recipe, preferences.current_date),
            validation_passed: dish.validationPassed
        })),
        nutrition_analysis: nutritionAnalysis,
        shopping_list: shoppingList,
        diversity_report: diversityReport,
        validation_summary: {
            total_candidates: matchedRecipes.length,
            validated_candidates: validationResult.validatedCandidates.length,
            repairs_needed: validationResult.repairSuggestions.length
        },
        // 个性化建议
        personalization: learner.getPersonalizedSuggestions(preferences)
    };
}

// 16. 优化菜单组合
function optimizeMenu(matchedRecipes, preferences) {
    const optimized = [];
    const usedPots = new Set();
    const usedFlavors = new Set();

    // 获取多样性控制器实例
    const diversityController = getDiversityController();

    // 应用多样性控制：过滤最近推荐的菜品
    let filteredCandidates = diversityController.filterRecentDishes(matchedRecipes);

    // 如果过滤后候选太少，允许部分重复
    if (filteredCandidates.length < 2) {
        filteredCandidates = matchedRecipes;
    }

    // 按优先级排序
    filteredCandidates.sort((a, b) => {
        // 结合多样性分数优化排序
        const diversityA = a.diversityScore || 0;
        const diversityB = b.diversityScore || 0;
        return (b.score + diversityB) - (a.score + diversityA);
    });

    for (const candidate of filteredCandidates) {
        const recipe = candidate.recipe;

        // 检查炊具冲突（避免重复使用）
        if (usedPots.has(recipe.cooking_pot) && usedPots.size >= 3) {
            continue;
        }

        // 检查味型重复
        if (usedFlavors.has(recipe.flavor_profile.primary)) {
            continue;
        }

        // 检查角色平衡
        const currentRoles = optimized.map(d => getDishRole(d.recipe));
        if (currentRoles.filter(r => r === getDishRole(recipe)).length >= 2) {
            continue;
        }

        // 添加到优化列表
        optimized.push({
            ...candidate,
            reasoning: generateReasoning(recipe, optimized, preferences)
        });

        // 记录已使用的属性
        usedPots.add(recipe.cooking_pot);
        usedFlavors.add(recipe.flavor_profile.primary);

        // 如果已经有足够的菜品，停止添加
        if (optimized.length >= config.performance.maxCandidates) {
            break;
        }
    }

    return optimized;
}

// 17. 生成理由
function generateReasoning(recipe, optimized, preferences) {
    const reasons = [];

    // 基础理由
    reasons.push('营养搭配合理');

    // 时令理由
    if (isInSeason(recipe, preferences.current_date)) {
        reasons.push('当季食材优先');
    }

    // 偏好理由
    if (preferences.favorites && preferences.favorites.some(fav =>
        fav.item_value === recipe.name && fav.confirmed)) {
        reasons.push('来自您的爱吃列表');
    }

    // 口味理由
    if (preferences.flavor_tags) {
        const hasPreferredFlavor = recipe.flavor_profile.secondary &&
            preferences.flavor_tags.some(flavor =>
                recipe.flavor_profile.secondary.includes(flavor));
        if (hasPreferredFlavor) {
            reasons.push('符合您的口味偏好');
        }
    }

    return reasons.join('，');
}

// 18. 判断是否在时令期
function isInSeason(recipe, currentDate) {
    const seasonalScore = calculateSeasonalScoreForRecipe(recipe, new Date(currentDate));
    return seasonalScore >= 0.7;
}

// 19. 获取菜品角色
function getDishRole(recipe) {
    if (recipe.cuisine === '湖北菜') {
        return '主荤';
    } else if (recipe.difficulty === '简单') {
        return '配菜';
    } else {
        return '主荤';
    }
}

// 20. 获取时令说明
function getSeasonalNote(recipe, currentDate) {
    const date = new Date(currentDate);
    const month = date.getMonth() + 1;

    // 检查主要食材的时令性
    const mainVegetable = recipe.ingredients.main.find(ing =>
        ing.includes('菜') || ing.includes('藕') || ing.includes('笋') ||
        ing.includes('瓜') || ing.includes('茄') || ing.includes('椒'));

    if (mainVegetable && seasonalVegetables[mainVegetable]) {
        const optimalMonths = seasonalVegetables[mainVegetable].optimal_months;
        if (optimalMonths.includes(month)) {
            return `${mainVegetable}为${month}月时令蔬菜`;
        }
    }

    return '食材新鲜';
}

// 21. 生成菜单主题
function generateMenuTheme(dishes, preferences) {
    const date = new Date(preferences.current_date);
    const month = date.getMonth() + 1;

    let season = '';
    if (month >= 3 && month <= 5) season = '春';
    else if (month >= 6 && month <= 8) season = '夏';
    else if (month >= 9 && month <= 11) season = '秋';
    else season = '冬';

    let style = preferences.meal_style || '家常菜';

    return `${season}季时令${style}`;
}

// 导出主要功能
// 生成示例菜单（3人下饭晚饭）
function generateExampleMenu() {
    // 示例用户偏好
    const examplePreferences = {
        num_people: 3,
        location: '湖北武汉',
        meal_style: '下饭菜',
        flavor_tags: ['咸鲜', '微辣'],
        dislikes: [
            { item_type: 'ingredient', item_value: '香菜', confirmed: true }
        ],
        favorites: [
            { item_type: 'dish', item_value: '蒜苔炒肉丝', confirmed: true }
        ],
        current_date: new Date().toISOString().split('T')[0]
    };

    // 生成菜单
    return generateMealPlan(examplePreferences);
}

// 导出主要功能
module.exports = {
    generateMealPlan,

    // 新增：简化API方法
    generateQuickMenu: function(num_people = 4) {
        // 使用所有默认值，只需人数
        const preferences = {
            num_people: num_people
        };
        return generateMealPlan(preferences);
    },

    generateRandomMenu: function(num_people = 4) {
        // 随机推荐模式
        const preferences = {
            num_people: num_people,
            random_seed: Date.now()
        };
        return generateMealPlan(preferences);
    },

    // 获取学习器实例（用于交互记录）
    getPreferenceLearner: () => getPreferenceLearner(),

    // 获取多样性控制器（用于调试）
    getDiversityController: () => getDiversityController(),

    // 保持向后兼容
    calculateSeasonalScore,
    calculateNutritionScore,
    analyzeNutrition,
    generateShoppingList,
    matchRecipes,
    handlePreferenceConfirmation,
    validateRecipeComposition,
    validateAndRepairRecipes,
    extractIngredientsFromName,
    generateExampleMenu
};