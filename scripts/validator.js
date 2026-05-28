/**
 * 输入验证模块
 *
 * [INPUT]: 无依赖
 * [OUTPUT]: 对外提供用户偏好验证、日期验证、数据格式验证等功能
 * [POS]: diet-plans 的输入验证中心，确保所有输入参数的有效性
 * [PROTOCOL]: 变更时更新此文件，然后检查验证逻辑的使用
 */

const config = require('./config.js');

/**
 * 验证日期格式是否正确
 * @param {string} dateString 日期字符串
 * @returns {boolean} 是否为有效的日期格式
 */
module.exports.isValidDate = function(dateString) {
    const regex = config.validation.datePattern;
    return regex.test(dateString);
};

/**
 * 验证用餐人数是否有效
 * @param {number} numPeople 用餐人数
 * @returns {boolean} 是否为有效的用餐人数
 */
module.exports.isValidNumPeople = function(numPeople) {
    const num = parseInt(numPeople);
    return !isNaN(num) && num >= config.validation.minPeople && num <= config.validation.maxPeople;
};

/**
 * 验证食材标签是否有效
 * @param {Object} ingredient 食材标签对象
 * @returns {boolean} 是否为有效的食材标签
 */
module.exports.isValidIngredientTag = function(ingredient) {
    if (!ingredient || typeof ingredient !== 'object') {
        return false;
    }

    // 检查必需字段
    if (!ingredient.item_type || !ingredient.item_value) {
        return false;
    }

    // 检查item_type的有效值
    const validTypes = ['ingredient', 'dish', 'flavor'];
    if (!validTypes.includes(ingredient.item_type)) {
        return false;
    }

    // 检查item_value不为空
    if (typeof ingredient.item_value !== 'string' || ingredient.item_value.trim() === '') {
        return false;
    }

    // 如果有confirmed字段，必须是布尔值
    if (ingredient.hasOwnProperty('confirmed') && typeof ingredient.confirmed !== 'boolean') {
        return false;
    }

    return true;
};

/**
 * 验证口味标签是否有效
 * @param {Array} flavorTags 口味标签数组
 * @returns {boolean} 是否为有效的口味标签数组
 */
module.exports.isValidFlavorTags = function(flavorTags) {
    if (!Array.isArray(flavorTags)) {
        return false;
    }

    // 检查数量限制
    if (flavorTags.length > config.validation.maxFlavorTags) {
        return false;
    }

    // 检查每个标签
    for (const tag of flavorTags) {
        if (typeof tag !== 'string' || tag.trim() === '') {
            return false;
        }
    }

    return true;
};

/**
 * 验证用户偏好输入
 * @param {Object} preferences 用户偏好对象
 * @returns {Object} 验证结果对象
 */
module.exports.validateUserPreferences = function(preferences) {
    const errors = [];

    // 验证必需字段
    if (!preferences || typeof preferences !== 'object') {
        errors.push({
            field: 'preferences',
            message: '用户偏好必须是一个对象'
        });
        return {
            valid: false,
            errors: errors
        };
    }

    // 验证用餐人数
    if (!preferences.num_people) {
        errors.push({
            field: 'num_people',
            message: '缺少必需参数：num_people'
        });
    } else if (!this.isValidNumPeople(preferences.num_people)) {
        errors.push({
            field: 'num_people',
            message: `用餐人数必须是${config.validation.minPeople}-${config.validation.maxPeople}之间的数字`
        });
    }

    // 验证日期格式（如果提供）
    if (preferences.current_date && !this.isValidDate(preferences.current_date)) {
        errors.push({
            field: 'current_date',
            message: '日期格式不正确，应为YYYY-MM-DD'
        });
    }

    // 验证地点（如果提供）
    if (preferences.location && typeof preferences.location !== 'string') {
        errors.push({
            field: 'location',
            message: '地点必须是字符串'
        });
    }

    // 验证饮食风格（如果提供）
    if (preferences.meal_style && typeof preferences.meal_style !== 'string') {
        errors.push({
            field: 'meal_style',
            message: '饮食风格必须是字符串'
        });
    }

    // 验证口味标签（如果提供）
    if (preferences.flavor_tags && !this.isValidFlavorTags(preferences.flavor_tags)) {
        errors.push({
            field: 'flavor_tags',
            message: `口味标签必须是数组，最多${config.validation.maxFlavorTags}个元素`
        });
    }

    // 验证忌口（如果提供）
    if (preferences.dislikes && Array.isArray(preferences.dislikes)) {
        if (preferences.dislikes.length > config.validation.maxDislikes) {
            errors.push({
                field: 'dislikes',
                message: `忌口数量不能超过${config.validation.maxDislikes}个`
            });
        } else {
            for (let i = 0; i < preferences.dislikes.length; i++) {
                if (!this.isValidIngredientTag(preferences.dislikes[i])) {
                    errors.push({
                        field: `dislikes[${i}]`,
                        message: '忌口标签格式不正确'
                    });
                }
            }
        }
    } else if (preferences.dislikes) {
        errors.push({
            field: 'dislikes',
            message: 'dislikes必须是数组'
        });
    }

    // 验证收藏（如果提供）
    if (preferences.favorites && Array.isArray(preferences.favorites)) {
        if (preferences.favorites.length > config.validation.maxFavorites) {
            errors.push({
                field: 'favorites',
                message: `收藏数量不能超过${config.validation.maxFavorites}个`
            });
        } else {
            for (let i = 0; i < preferences.favorites.length; i++) {
                if (!this.isValidIngredientTag(preferences.favorites[i])) {
                    errors.push({
                        field: `favorites[${i}]`,
                        message: '收藏标签格式不正确'
                    });
                }
            }
        }
    } else if (preferences.favorites) {
        errors.push({
            field: 'favorites',
            message: 'favorites必须是数组'
        });
    }

    return {
        valid: errors.length === 0,
        errors: errors,
        suggestions: this.generateValidationSuggestions(errors)
    };
};

/**
 * 生成验证建议
 * @param {Array} errors 错误数组
 * @returns {Array} 建议数组
 */
module.exports.generateValidationSuggestions = function(errors) {
    const suggestions = [];

    for (const error of errors) {
        switch (error.field) {
            case 'num_people':
                suggestions.push({
                    field: 'num_people',
                    message: '建议使用3-10之间的数字，如4人或6人'
                });
                break;

            case 'current_date':
                suggestions.push({
                    field: 'current_date',
                    message: '建议格式：2024-05-28（留空将自动使用今天）'
                });
                break;

            case 'dislikes':
                suggestions.push({
                    field: 'dislikes',
                    message: '示例：[{item_type: "ingredient", item_value: "香菜"}]'
                });
                break;

            case 'favorites':
                suggestions.push({
                    field: 'favorites',
                    message: '示例：[{item_type: "dish", item_value: "蒜苔炒肉丝"}]'
                });
                break;

            default:
                suggestions.push({
                    field: error.field,
                    message: `请检查${error.field}字段的格式`
                });
        }
    }

    return suggestions;
};

/**
 * 验证菜谱数据
 * @param {Object} recipe 菜谱对象
 * @returns {Object} 验证结果
 */
module.exports.validateRecipe = function(recipe) {
    const errors = [];

    // 验证必需字段
    const requiredFields = ['id', 'name', 'cuisine', 'meal_style', 'ingredients', 'flavor_profile'];
    for (const field of requiredFields) {
        if (!recipe[field]) {
            errors.push({
                field: field,
                message: `缺少必需字段：${field}`
            });
        }
    }

    // 验证ingredients结构
    if (recipe.ingredients) {
        const ingredientFields = ['main', 'secondary', 'seasoning'];
        for (const field of ingredientFields) {
            if (!Array.isArray(recipe.ingredients[field])) {
                errors.push({
                    field: `ingredients.${field}`,
                    message: `ingredients.${field}必须是数组`
                });
            }
        }
    }

    // 验证flavor_profile结构
    if (recipe.flavor_profile) {
        if (!recipe.flavor_profile.primary) {
            errors.push({
                field: 'flavor_profile.primary',
                message: 'flavor_profile缺少primary字段'
            });
        }
    }

    return {
        valid: errors.length === 0,
        errors: errors
    };
};

/**
 * 验证时令数据
 * @param {Object} seasonalData 时令数据对象
 * @param {string} vegetableName 蔬菜名称
 * @returns {Object} 验证结果
 */
module.exports.validateSeasonalData = function(seasonalData, vegetableName) {
    const errors = [];

    if (!seasonalData) {
        return {
            valid: false,
            errors: [{
                field: 'vegetable',
                message: `蔬菜"${vegetableName}"没有时令数据`
            }]
        };
    }

    // 验证optimal_months
    if (!Array.isArray(seasonalData.optimal_months)) {
        errors.push({
            field: 'optimal_months',
            message: 'optimal_months必须是数组'
        });
    } else {
        for (const month of seasonalData.optimal_months) {
            if (typeof month !== 'number' || month < 1 || month > 12) {
                errors.push({
                    field: 'optimal_months',
                    message: '月份必须是1-12之间的数字'
                });
                break;
            }
        }
    }

    return {
        valid: errors.length === 0,
        errors: errors
    };
};

/**
 * 快速验证（只验证必需字段）
 * @param {Object} preferences 用户偏好
 * @returns {boolean} 是否通过快速验证
 */
module.exports.quickValidate = function(preferences) {
    // 只验证最重要的字段
    if (!preferences || typeof preferences !== 'object') {
        return false;
    }

    // 验证用餐人数
    if (!preferences.num_people || !this.isValidNumPeople(preferences.num_people)) {
        return false;
    }

    // 验证基本的对象结构
    const basicFields = ['location', 'meal_style', 'flavor_tags', 'dislikes', 'favorites'];
    for (const field of basicFields) {
        if (preferences[field] && typeof preferences[field] !== typeof (field === 'location' ? '' : [])) {
            return false;
        }
    }

    return true;
};

/**
 * 获取验证规则摘要
 * @returns {Object} 验证规则摘要
 */
module.exports.getValidationRules = function() {
    return {
        num_people: {
            type: 'number',
            min: config.validation.minPeople,
            max: config.validation.maxPeople,
            required: true
        },
        location: {
            type: 'string',
            required: false,
            default: config.defaults.location
        },
        meal_style: {
            type: 'string',
            required: false,
            default: config.defaults.mealStyle
        },
        flavor_tags: {
            type: 'array',
            maxItems: config.validation.maxFlavorTags,
            required: false
        },
        dislikes: {
            type: 'array',
            maxItems: config.validation.maxDislikes,
            required: false,
            itemType: 'object'
        },
        favorites: {
            type: 'array',
            maxItems: config.validation.maxFavorites,
            required: false,
            itemType: 'object'
        },
        current_date: {
            type: 'string',
            pattern: config.validation.datePattern,
            required: false,
            default: config.defaults.currentDate
        }
    };
};