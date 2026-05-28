/**
 * 偏好辅助模块
 *
 * [INPUT]: 依赖 scripts/config.js
 * [OUTPUT]: 对外提供默认值应用、口味推断、偏好处理功能
 * [POS]: diet-plans 的偏好处理中心，智能补全用户输入
 * [PROTOCOL]: 变更时更新此文件，然后检查偏好逻辑的使用
 */

const config = require('./config.js');

/**
 * 应用默认值到用户输入
 * @param {Object} userInput 用户原始输入
 * @returns {Object} 应用默认值后的完整偏好对象
 */
module.exports.applyDefaults = function(userInput) {
    const defaults = config.defaults;

    return {
        // 必需参数：直接使用用户输入
        num_people: userInput.num_people,

        // 可选参数：智能补全（用户输入优先，没有则使用默认值）
        location: userInput.location || defaults.location,
        meal_style: userInput.meal_style || defaults.mealStyle,
        flavor_tags: userInput.flavor_tags || this.inferFlavorTags(userInput),

        // 偏好参数：允许空数组
        dislikes: userInput.dislikes || [],
        favorites: userInput.favorites || [],

        // 日期参数：用户输入优先，没有则使用今天
        current_date: userInput.current_date || defaults.currentDate
    };
};

/**
 * 根据饮食风格推断口味标签
 * @param {Object} userInput 用户输入
 * @returns {Array} 推断出的口味标签数组
 */
module.exports.inferFlavorTags = function(userInput) {
    // 如果用户已经提供了口味标签，直接返回
    if (userInput.flavor_tags && Array.isArray(userInput.flavor_tags) && userInput.flavor_tags.length > 0) {
        return userInput.flavor_tags;
    }

    // 如果用户指定了饮食风格，基于风格推断口味
    const mealStyle = userInput.meal_style || config.defaults.mealStyle;
    const styleFlavorMap = {
        '下饭菜': ['咸鲜', '微辣'],
        '下酒菜': ['咸香', '微辣'],
        '清淡': ['清淡', '鲜美'],
        '轻食': ['清淡', '原味'],
        '低GI': ['清淡', '低糖'],
        '家常菜': ['咸鲜', '下饭'],
        '汤品': ['清淡', '鲜美'],
        '烧烤': ['香辣', '孜然'],
        '火锅': ['麻辣', '鲜香']
    };

    // 返回匹配的口味标签，如果没有匹配则使用默认
    return styleFlavorMap[mealStyle] || ['咸鲜'];
};

/**
 * 标准化用户偏好
 * @param {Object} userInput 用户原始输入
 * @returns {Object} 标准化后的偏好对象
 */
module.exports.standardizePreferences = function(userInput) {
    const standardized = this.applyDefaults(userInput);

    // 确保dislikes和favorites格式正确
    standardized.dislikes = this.standardizeIngredientTags(standardized.dislikes);
    standardized.favorites = this.standardizeIngredientTags(standardized.favorites);

    // 确保flavor_tags是字符串数组
    if (Array.isArray(standardized.flavor_tags)) {
        standardized.flavor_tags = standardized.flavor_tags
            .map(tag => typeof tag === 'string' ? tag.trim() : String(tag))
            .filter(tag => tag.length > 0);
    }

    return standardized;
};

/**
 * 标准化食材标签
 * @param {Array} tags 食材标签数组
 * @returns {Array} 标准化后的标签数组
 */
module.exports.standardizeIngredientTags = function(tags) {
    if (!Array.isArray(tags)) {
        return [];
    }

    return tags.map(tag => {
        if (typeof tag === 'string') {
            // 如果是字符串，转换为标准格式
            return {
                item_type: 'ingredient',
                item_value: tag.trim(),
                confirmed: true
            };
        } else if (typeof tag === 'object' && tag.item_value) {
            // 如果是对象，确保格式正确
            return {
                item_type: tag.item_type || 'ingredient',
                item_value: String(tag.item_value).trim(),
                confirmed: Boolean(tag.confirmed),
                note: tag.note || ''
            };
        }
        return null;
    }).filter(tag => tag !== null);
};

/**
 * 合并偏好（用于处理多次偏好输入）
 * @param {Array} preferencesArray 偏好数组
 * @returns {Object} 合并后的偏好对象
 */
module.exports.mergePreferences = function(preferencesArray) {
    if (!Array.isArray(preferencesArray) || preferencesArray.length === 0) {
        return this.applyDefaults({});
    }

    // 从第一个偏好开始合并
    let merged = this.applyDefaults(preferencesArray[0]);

    // 依次合并后续偏好
    for (let i = 1; i < preferencesArray.length; i++) {
        const current = preferencesArray[i];

        // 合并dislikes：去重
        merged.dislikes = this.mergeTags(merged.dislikes, current.dislikes);

        // 合并favorites：去重
        merged.favorites = this.mergeTags(merged.favorites, current.favorites);

        // 合并flavor_tags：去重并保持顺序
        merged.flavor_tags = this.mergeTags(merged.flavor_tags, current.flavor_tags);

        // 地点和风格以后面的为准
        if (current.location) {
            merged.location = current.location;
        }
        if (current.meal_style) {
            merged.meal_style = current.meal_style;
        }
    }

    return merged;
};

/**
 * 合并标签数组（去重）
 * @param {Array} baseTags 基础标签数组
 * @param {Array} newTags 新增标签数组
 * @returns {Array} 合并后的标签数组
 */
module.exports.mergeTags = function(baseTags, newTags) {
    if (!newTags || !Array.isArray(newTags)) {
        return baseTags || [];
    }

    // 创建已存在标签的映射
    const existingMap = new Map();
    (baseTags || []).forEach(tag => {
        const key = this.getTagKey(tag);
        existingMap.set(key, tag);
    });

    // 添加新标签（去重）
    const merged = [...(baseTags || [])];
    newTags.forEach(newTag => {
        const key = this.getTagKey(newTag);
        if (!existingMap.has(key)) {
            merged.push(newTag);
            existingMap.set(key, newTag);
        }
    });

    return merged;
};

/**
 * 获取标签的唯一键（用于去重）
 * @param {Object|string} tag 标签对象或字符串
 * @returns {string} 唯一键
 */
module.exports.getTagKey = function(tag) {
    if (typeof tag === 'string') {
        return `ingredient:${tag}`;
    } else if (tag && tag.item_type && tag.item_value) {
        return `${tag.item_type}:${tag.item_value}`;
    }
    return '';
};

/**
 * 检查偏好冲突
 * @param {Object} preferences 偏好对象
 * @returns {Object} 冲突检查结果
 */
module.exports.checkConflicts = function(preferences) {
    const conflicts = [];

    // 检查dislikes和favorites的冲突
    const dislikeMap = new Map();
    preferences.dislikes.forEach(dislike => {
        const key = this.getTagKey(dislike);
        dislikeMap.set(key, dislike);
    });

    preferences.favorites.forEach(favorite => {
        const key = this.getTagKey(favorite);
        if (dislikeMap.has(key)) {
            conflicts.push({
                type: 'conflict',
                message: `同时出现在收藏和忌口中：${favorite.item_value || favorite}`,
                items: {
                    dislike: dislikeMap.get(key),
                    favorite: favorite
                }
            });
        }
    });

    // 检查口味冲突
    if (preferences.flavor_tags && Array.isArray(preferences.flavor_tags)) {
        const conflictingFlavors = ['麻辣', '清淡', '咸鲜', '酸甜'];
        const foundFlavors = preferences.flavor_tags.filter(f => conflictingFlavors.includes(f));

        if (foundFlavors.length > 2) {
            conflicts.push({
                type: 'flavor',
                message: '同时指定了多种冲突的口味，可能影响推荐质量',
                items: { foundFlavors: foundFlavors }
            });
        }
    }

    return {
        hasConflicts: conflicts.length > 0,
        conflicts: conflicts
    };
};

/**
 * 智能建议基于偏好的调整
 * @param {Object} preferences 用户偏好
 * @returns {Object} 建议对象
 */
module.exports.getSuggestions = function(preferences) {
    const suggestions = [];

    // 分析人数建议
    if (preferences.num_people > 8) {
        suggestions.push({
            type: 'portion',
            message: `人数较多（${preferences.num_people}人），建议增加汤品或主食`,
            priority: 'medium'
        });
    }

    // 分析口味建议
    if (preferences.flavor_tags && preferences.flavor_tags.includes('清淡')) {
        suggestions.push({
            type: 'health',
            message: '选择清淡口味，建议减少油盐用量',
            priority: 'low'
        });
    }

    // 分析忌口建议
    if (preferences.dislikes && preferences.dislikes.length > 5) {
        suggestions.push({
            type: 'restriction',
            message: '忌口较多，可能会限制菜谱选择',
            priority: 'high'
        });
    }

    // 分析季节建议
    const month = new Date(preferences.current_date || new Date()).getMonth() + 1;
    if (month >= 6 && month <= 8) {
        suggestions.push({
            type: 'seasonal',
            message: '夏季建议选择清淡菜品，多汤水少油腻',
            priority: 'medium'
        });
    }

    return {
        suggestions: suggestions,
        count: suggestions.length
    };
};

/**
 * 快速偏好验证（简化版）
 * @param {Object} preferences 用户偏好
 * @returns {boolean} 是否通过快速验证
 */
module.exports.quickValidate = function(preferences) {
    // 检查必需字段
    if (!preferences || typeof preferences !== 'object') {
        return false;
    }

    if (!preferences.num_people || preferences.num_people < 3 || preferences.num_people > 20) {
        return false;
    }

    // 检查基本结构
    const optionalFields = ['location', 'meal_style', 'flavor_tags', 'dislikes', 'favorites'];
    for (const field of optionalFields) {
        if (preferences[field] && preferences[field].constructor !== Array && typeof preferences[field] !== 'string') {
            return false;
        }
    }

    return true;
};