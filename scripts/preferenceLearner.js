/**
 * 偏好学习模块
 *
 * [INPUT]: 依赖 scripts/config.js
 * [OUTPUT]: 对外提供会话级偏好学习、模式分析、个性化推荐功能
 * [POS]: diet-plans 的个性化推荐引擎，基于用户历史优化推荐质量
 * [PROTOCOL]: 变更时更新此文件，然后检查学习逻辑的使用
 */

const config = require('./config.js');

/**
 * 偏好学习器类
 */
class PreferenceLearner {
    constructor() {
        this.sessionHistory = [];  // 会话历史记录
        this.frequencyMap = new Map();  // 菜品频率统计
        this.patterns = {  // 偏好模式分析
            mealStyles: new Map(),
            flavorCombinations: new Map(),
            cookwareUsage: new Map(),
            ingredientFrequency: new Map()
        };
        this.recentDishes = new Set();  // 最近推荐的菜品（用于多样性）
    }

    /**
     * 记录用户交互
     * @param {Object} preferences 用户偏好
     * @param {Object} selectedMenu 选择的菜单
     */
    recordInteraction(preferences, selectedMenu) {
        if (!preferences || !selectedMenu || !selectedMenu.dishes) {
            return;
        }

        const interaction = {
            timestamp: Date.now(),
            preferences: { ...preferences },  // 深拷贝
            selectedDishes: selectedMenu.dishes.map(d => ({
                name: d.name,
                role: d.role,
                pot: d.pot
            })),
            menuTheme: selectedMenu.menu_theme,
            sessionKey: this.generateSessionKey()
        };

        // 添加到历史记录
        this.sessionHistory.push(interaction);

        // 更新频率统计
        this.updateFrequencyMap(interaction);

        // 分析模式
        this.analyzePatterns(interaction);

        // 维护历史记录大小
        this.enforceHistoryLimit();

        console.log('📊 交互已记录:', interaction.selectedDishes.map(d => d.name).join(', '));
    }

    /**
     * 更新频率映射
     * @param {Object} interaction 交互记录
     */
    updateFrequencyMap(interaction) {
        interaction.selectedDishes.forEach(dish => {
            const count = this.frequencyMap.get(dish.name) || 0;
            this.frequencyMap.set(dish.name, count + 1);

            // 更新食材频率
            this.updateIngredientFrequency(dish.name);
        });
    }

    /**
     * 更新食材频率
     * @param {string} dishName 菜品名称
     */
    updateIngredientFrequency(dishName) {
        // 这里应该根据菜谱数据提取食材，暂时简化处理
        const ingredients = this.extractIngredientsFromDish(dishName);
        ingredients.forEach(ingredient => {
            const count = this.patterns.ingredientFrequency.get(ingredient) || 0;
            this.patterns.ingredientFrequency.set(ingredient, count + 1);
        });
    }

    /**
     * 分析偏好模式
     * @param {Object} interaction 交互记录
     */
    analyzePatterns(interaction) {
        // 分析饮食风格模式
        if (interaction.preferences.meal_style) {
            const style = interaction.preferences.meal_style;
            const count = this.patterns.mealStyles.get(style) || 0;
            this.patterns.mealStyles.set(style, count + 1);
        }

        // 分析口味组合模式
        if (interaction.preferences.flavor_tags && Array.isArray(interaction.preferences.flavor_tags)) {
            const flavorCombo = interaction.preferences.flavor_tags.join('+');
            const count = this.patterns.flavorCombinations.get(flavorCombo) || 0;
            this.patterns.flavorCombinations.set(flavorCombo, count + 1);
        }

        // 分析炊具使用模式
        interaction.selectedDishes.forEach(dish => {
            if (dish.pot) {
                const count = this.patterns.cookwareUsage.get(dish.pot) || 0;
                this.patterns.cookwareUsage.set(dish.pot, count + 1);
            }
        });
    }

    /**
     * 生成会话键
     * @returns {string} 会话键
     */
    generateSessionKey() {
        return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * 提取菜品中的食材（简化版）
     * @param {string} dishName 菜品名称
     * @returns {Array} 食材数组
     */
    extractIngredientsFromDish(dishName) {
        // 这里应该从菜谱数据中提取，暂时使用关键词匹配
        const ingredientMap = {
            '番茄': ['番茄'],
            '鸡蛋': ['鸡蛋'],
            '蒜苔': ['蒜苔'],
            '肉丝': ['猪肉'],
            '鱼': ['鱼肉'],
            '排骨': ['排骨'],
            '冬瓜': ['冬瓜'],
            '苋菜': ['苋菜']
        };

        for (const [key, ingredients] of Object.entries(ingredientMap)) {
            if (dishName.includes(key)) {
                return ingredients;
            }
        }

        return [];
    }

    /**
     * 维护历史记录大小限制
     */
    enforceHistoryLimit() {
        const maxHistory = config.learning.maxSessionHistory;
        if (this.sessionHistory.length > maxHistory) {
            // 移除最旧的记录
            const removed = this.sessionHistory.shift();
            console.log('🗑️ 移除最旧的会话记录:', removed.timestamp);
        }
    }

    /**
     * 获取个性化建议
     * @param {Object} preferences 当前偏好
     * @returns {Object} 个性化建议
     */
    getPersonalizedSuggestions(preferences) {
        const suggestions = {
            frequentlySelected: [],
            preferredStyles: [],
            favoriteFlavors: [],
            cookwarePreferences: [],
            ingredientPreferences: []
        };

        // 分析高频菜品
        this.frequencyMap.forEach((count, dishName) => {
            if (count >= config.learning.minSelectionCount) {
                suggestions.frequentlySelected.push({
                    name: dishName,
                    count: count,
                    score: this.calculatePersonalizationScore(dishName, preferences)
                });
            }
        });

        // 分析饮食风格偏好
        this.patterns.mealStyles.forEach((count, style) => {
            if (count >= config.learning.minSelectionCount) {
                suggestions.preferredStyles.push({
                    style: style,
                    count: count,
                    confidence: count / this.sessionHistory.length
                });
            }
        });

        // 分析口味偏好
        this.patterns.flavorCombinations.forEach((count, flavorCombo) => {
            if (count >= config.learning.minSelectionCount) {
                suggestions.favoriteFlavors.push({
                    combination: flavorCombo,
                    count: count,
                    flavors: flavorCombo.split('+')
                });
            }
        });

        // 分析炊具偏好
        this.patterns.cookwareUsage.forEach((count, cookware) => {
            if (count >= config.learning.minSelectionCount) {
                suggestions.cookwarePreferences.push({
                    type: cookware,
                    count: count,
                    percentage: (count / this.getTotalDishCount() * 100).toFixed(1)
                });
            }
        });

        // 分析食材偏好
        this.patterns.ingredientFrequency.forEach((count, ingredient) => {
            if (count >= config.learning.minSelectionCount) {
                suggestions.ingredientPreferences.push({
                    name: ingredient,
                    count: count
                });
            }
        });

        return suggestions;
    }

    /**
     * 计算菜品的个性化分数
     * @param {string} dishName 菜品名称
     * @param {Object} preferences 当前偏好
     * @returns {number} 个性化分数
     */
    calculatePersonalizationScore(dishName, preferences) {
        let score = 0;

        // 基于频率的基本分数
        const frequency = this.frequencyMap.get(dishName) || 0;
        score += frequency * 0.1;

        // 基于历史匹配度
        const historicalMatches = this.getHistoricalMatches(dishName, preferences);
        score += historicalMatches * 0.2;

        // 基于最近时间（最近选择的菜品有更高的权重）
        const recencyBonus = this.calculateRecencyBonus(dishName);
        score += recencyBonus * 0.1;

        // 避免重复推荐的惩罚
        if (this.recentDishes.has(dishName)) {
            score -= 0.3;
        }

        return Math.min(Math.max(score, 0), 1);
    }

    /**
     * 获取历史匹配度
     * @param {string} dishName 菜品名称
     * @param {Object} preferences 当前偏好
     * @returns {number} 匹配度
     */
    getHistoricalMatches(dishName, preferences) {
        let matches = 0;
        let total = 0;

        this.sessionHistory.forEach(interaction => {
            total++;
            if (this.isSimilarPreferences(interaction.preferences, preferences)) {
                if (interaction.selectedDishes.some(d => d.name === dishName)) {
                    matches++;
                }
            }
        });

        return total > 0 ? matches / total : 0;
    }

    /**
     * 判断偏好是否相似
     * @param {Object} pref1 偏好1
     * @param {Object} pref2 偏好2
     * @returns {boolean} 是否相似
     */
    isSimilarPreferences(pref1, pref2) {
        // 比较饮食风格
        if (pref1.meal_style !== pref2.meal_style) {
            return false;
        }

        // 比较口味标签（允许2个标签的差异）
        if (pref1.flavor_tags && pref2.flavor_tags) {
            const diff = pref1.flavor_tags.filter(tag => !pref2.flavor_tags.includes(tag))
                .concat(pref2.flavor_tags.filter(tag => !pref1.flavor_tags.includes(tag)));
            if (diff.length > 2) {
                return false;
            }
        }

        return true;
    }

    /**
     * 计算时间衰减分数
     * @param {string} dishName 菜品名称
     * @returns {number} 时间衰减分数
     */
    calculateRecencyBonus(dishName) {
        let totalRecency = 0;
        let count = 0;

        this.sessionHistory.forEach(interaction => {
            if (interaction.selectedDishes.some(d => d.name === dishName)) {
                const age = Date.now() - interaction.timestamp;
                const recency = Math.exp(-age / (7 * 24 * 60 * 60 * 1000)); // 7天衰减
                totalRecency += recency;
                count++;
            }
        });

        return count > 0 ? totalRecency / count : 0;
    }

    /**
     * 添加到最近推荐列表
     * @param {string} dishName 菜品名称
     */
    addRecentDish(dishName) {
        this.recentDishes.add(dishName);

        // 维护列表大小
        const maxRecent = config.learning.recentDishLimit;
        if (this.recentDishes.size > maxRecent) {
            const firstDish = this.recentDishes.values().next().value;
            this.recentDishes.delete(firstDish);
        }
    }

    /**
     * 获取总菜品数量
     * @returns {number} 总菜品数量
     */
    getTotalDishCount() {
        let total = 0;
        this.patterns.cookwareUsage.forEach(count => {
            total += count;
        });
        return total || 1; // 避免除以0
    }

    /**
     * 获取学习统计
     * @returns {Object} 学习统计
     */
    getLearningStats() {
        return {
            sessionCount: this.sessionHistory.length,
            uniqueDishes: this.frequencyMap.size,
            uniqueStyles: this.patterns.mealStyles.size,
            mostFrequentDish: this.getMostFrequentItem(this.frequencyMap),
            preferredStyle: this.getMostFrequentItem(this.patterns.mealStyles),
            preferredFlavor: this.getMostFrequentItem(this.patterns.flavorCombinations),
            diversityScore: this.calculateDiversityScore(),
            learningStrength: this.calculateLearningStrength()
        };
    }

    /**
     * 获取最频繁的项目
     * @param {Map} map 映射
     * @returns {Object} 最频繁的项目
     */
    getMostFrequentItem(map) {
        let maxCount = 0;
        let maxItem = null;

        map.forEach((count, key) => {
            if (count > maxCount) {
                maxCount = count;
                maxItem = key;
            }
        });

        return {
            item: maxItem,
            count: maxCount
        };
    }

    /**
     * 计算多样性分数
     * @returns {number} 多样性分数
     */
    calculateDiversityScore() {
        if (this.sessionHistory.length === 0) return 0;

        const uniqueDishes = new Set();
        this.sessionHistory.forEach(interaction => {
            interaction.selectedDishes.forEach(dish => {
                uniqueDishes.add(dish.name);
            });
        });

        return uniqueDishes.size / (this.sessionHistory.length * 4); // 假设每餐4个菜
    }

    /**
     * 计算学习强度
     * @returns {number} 学习强度分数
     */
    calculateLearningStrength() {
        const stats = this.getLearningStats();
        // 基于会话数量和菜品数量的综合评分
        return Math.min((stats.sessionCount * 0.3 + stats.uniqueDishes * 0.7) / 10, 1);
    }

    /**
     * 重置学习器
     */
    reset() {
        this.sessionHistory = [];
        this.frequencyMap.clear();
        this.patterns = {
            mealStyles: new Map(),
            flavorCombinations: new Map(),
            cookwareUsage: new Map(),
            ingredientFrequency: new Map()
        };
        this.recentDishes.clear();
        console.log('🔄 学习器已重置');
    }
}

// 单例模式
let learnerInstance = null;

module.exports = {
    /**
     * 获取学习器实例
     * @returns {PreferenceLearner} 学习器实例
     */
    getInstance: function() {
        if (!learnerInstance) {
            learnerInstance = new PreferenceLearner();
        }
        return learnerInstance;
    },

    /**
     * 创建新的学习器实例（用于测试或重置）
     * @returns {PreferenceLearner} 新的学习器实例
     */
    createInstance: function() {
        return new PreferenceLearner();
    }
};