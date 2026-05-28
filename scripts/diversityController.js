/**
 * 多样性控制模块
 *
 * [INPUT]: 依赖 scripts/config.js
 * [OUTPUT]: 对外提供推荐多样性控制、重复检测、炊具平衡功能
 * [POS]: diet-plans 的多样性保证机制，避免推荐重复内容
 * [PROTOCOL]: 变更时更新此文件，然后检查多样性逻辑的使用
 */

const config = require('./config.js');

/**
 * 多样性控制器类
 */
class DiversityController {
    constructor() {
        this.recentDishes = new Set();  // 最近推荐的菜品
        this.recentCookware = new Map();  // 最近使用的炊具
        this.recentRoles = new Map();  // 最近使用的菜品角色
        this.diversityHistory = [];  // 多样性历史记录
        this.maxRecency = config.learning.recentDishLimit;  // 记住最近推荐的菜品数量
    }

    /**
     * 添加菜品到最近推荐列表
     * @param {Object} dish 菜品对象
     */
    addDish(dish) {
        // 添加菜品名称到集合
        this.recentDishes.add(dish.name);

        // 更新炊具使用记录
        if (dish.pot) {
            const count = this.recentCookware.get(dish.pot) || 0;
            this.recentCookware.set(dish.pot, count + 1);
        }

        // 更新角色使用记录
        if (dish.role) {
            const count = this.recentRoles.get(dish.role) || 0;
            this.recentRoles.set(dish.role, count + 1);
        }

        // 维护最近推荐列表大小
        this.enforceRecencyLimits();

        console.log(`🎯 添加推荐菜品: ${dish.name} (${dish.role}, ${dish.pot})`);
    }

    /**
     * 维护推荐列表大小限制
     */
    enforceRecencyLimits() {
        // 菜品数量限制
        if (this.recentDishes.size > this.maxRecency) {
            const dishes = Array.from(this.recentDishes);
            const oldestDish = dishes[dishes.length - this.maxRecency];
            this.recentDishes.delete(oldestDish);
        }

        // 炊具记录限制（保持最近5次使用）
        this.trimMapToSize(this.recentCookware, 5);

        // 角色记录限制（保持最近5次使用）
        this.trimMapToSize(this.recentRoles, 5);
    }

    /**
     * 修剪映射到指定大小
     * @param {Map} map 要修剪的映射
     * @param {number} size 目标大小
     */
    trimMapToSize(map, size) {
        if (map.size <= size) return;

        // 按值排序（降序）
        const sorted = Array.from(map.entries())
            .sort((a, b) => b[1] - a[1]);

        // 保留最近的size个记录
        map.clear();
        for (let i = 0; i < size && i < sorted.length; i++) {
            map.set(sorted[i][0], sorted[i][1]);
        }
    }

    /**
     * 检查菜品是否最近被推荐过
     * @param {string} dishName 菜品名称
     * @returns {boolean} 是否最近推荐过
     */
    isRecentlyRecommended(dishName) {
        return this.recentDishes.has(dishName);
    }

    /**
     * 过滤掉最近推荐的菜品
     * @param {Array} candidates 候选菜品数组
     * @returns {Array} 过滤后的候选数组
     */
    filterRecentDishes(candidates) {
        return candidates.filter(candidate =>
            !this.isRecentlyRecommended(candidate.name)
        );
    }

    /**
     * 计算菜品的多样性分数
     * @param {Array} dishes 菜品数组
     * @returns {number} 多样性分数（0-1）
     */
    calculateDiversityScore(dishes) {
        if (!dishes || dishes.length === 0) return 0;

        let diversityScore = 0;
        const factors = 3; // 考虑3个因素：菜品、炊具、角色

        // 1. 菜品多样性（检查是否有重复）
        const uniqueDishes = new Set(dishes.map(d => d.name));
        diversityScore += uniqueDishes.size / dishes.length;

        // 2. 炊具多样性
        const uniqueCookware = new Set(dishes.map(d => d.pot).filter(Boolean));
        const cookwareDiv = uniqueCookware.size / Math.max(dishes.length, 1);
        diversityScore += cookwareDiv;

        // 3. 角色多样性
        const uniqueRoles = new Set(dishes.map(d => d.role).filter(Boolean));
        const roleDiv = uniqueRoles.size / Math.max(dishes.length, 1);
        diversityScore += roleDiv;

        return diversityScore / factors;
    }

    /**
     * 优化候选列表的多样性
     * @param {Array} candidates 候选菜品数组
     * @param {Object} preferences 用户偏好
     * @returns {Array} 优化后的候选列表
     */
    optimizeDiversity(candidates, preferences) {
        // 如果候选数量不多，直接返回
        if (candidates.length <= 5) {
            return candidates;
        }

        // 计算每个候选的多样性得分
        const scoredCandidates = candidates.map(candidate => {
            let score = candidate.score || 0;

            // 检查重复推荐惩罚
            if (this.isRecentlyRecommended(candidate.name)) {
                score -= 0.3;
            }

            // 炊具多样性奖励
            const cookwareCount = this.recentCookware.get(candidate.pot) || 0;
            if (cookwareCount > 2) {
                score -= 0.1; // 该炊具已使用多次
            } else {
                score += 0.1; // 鼓励使用不同炊具
            }

            // 角色多样性奖励
            const roleCount = this.recentRoles.get(candidate.role) || 0;
            if (roleCount > 1) {
                score -= 0.1; // 该角色已使用多次
            } else {
                score += 0.1; // 鼓励使用不同角色
            }

            return {
                ...candidate,
                diversityScore: score
            };
        });

        // 按多样性得分排序
        scoredCandidates.sort((a, b) => (b.diversityScore + b.score) - (a.diversityScore + a.score));

        // 返回前N个候选
        return scoredCandidates.slice(0, config.performance.maxCandidates);
    }

    /**
     * 检查炊具冲突
     * @param {Array} dishes 菜品数组
     * @returns {Array} 冲突列表
     */
    checkCookwareConflicts(dishes) {
        const conflicts = [];
        const cookwareCount = new Map();

        // 统计炊具使用次数
        dishes.forEach(dish => {
            if (dish.pot) {
                const count = cookwareCount.get(dish.pot) || 0;
                cookwareCount.set(dish.pot, count + 1);
            }
        });

        // 检查炊具过度使用
        cookwareCount.forEach((count, cookware) => {
            if (count > 2) {
                conflicts.push({
                    type: 'cookware_overuse',
                    message: `炊具${cookware}被使用${count}次，建议减少使用`,
                    cookware: cookware,
                    count: count
                });
            }
        });

        return conflicts;
    }

    /**
     * 检查角色平衡
     * @param {Array} dishes 菜品数组
     * @returns {Array} 平衡建议
     */
    checkRoleBalance(dishes) {
        const suggestions = [];
        const roleCount = new Map();

        // 统计角色使用次数
        dishes.forEach(dish => {
            if (dish.role) {
                const count = roleCount.get(dish.role) || 0;
                roleCount.set(dish.role, count + 1);
            }
        });

        // 检查角色平衡
        const mainDishes = roleCount.get('主荤') || 0;
        const sideDishes = roleCount.get('配荤') || 0;
        const vegetarian = roleCount.get('素菜') || 0;

        // 主荤过多建议
        if (mainDishes > 2) {
            suggestions.push({
                type: 'role_balance',
                message: `主菜过多（${mainDishes}个），建议减少至1-2个`,
                current: mainDishes,
                recommended: 1
            });
        }

        // 素菜不足建议
        if (vegetarian < 2 && dishes.length >= 4) {
            suggestions.push({
                type: 'vegetable_balance',
                message: '建议增加2道以上素菜，保证营养均衡',
                current: vegetarian,
                recommended: 2
            });
        }

        return suggestions;
    }

    /**
     * 生成多样性报告
     * @param {Array} dishes 最终选择的菜品数组
     * @returns {Object} 多样性报告
     */
    generateDiversityReport(dishes) {
        const report = {
            totalDishes: dishes.length,
            uniqueDishes: new Set(dishes.map(d => d.name)).size,
            uniqueCookware: new Set(dishes.map(d => d.pot).filter(Boolean)).size,
            uniqueRoles: new Set(dishes.map(d => d.role).filter(Boolean)).size,
            diversityScore: this.calculateDiversityScore(dishes),
            cookwareConflicts: this.checkCookwareConflicts(dishes),
            roleBalance: this.checkRoleBalance(dishes),
            recentRecommendations: Array.from(this.recentDishes).slice(-5)
        };

        // 计算多样性等级
        if (report.diversityScore >= 0.8) {
            report.diversityLevel = 'excellent';
            report.diversityDescription = '多样性极佳，菜品、炊具、角色搭配合理';
        } else if (report.diversityScore >= 0.6) {
            report.diversityLevel = 'good';
            report.diversityDescription = '多样性良好，推荐内容丰富';
        } else if (report.diversityScore >= 0.4) {
            report.diversityLevel = 'fair';
            report.diversityDescription = '多样性一般，建议尝试更多样化选择';
        } else {
            report.diversityLevel = 'poor';
            report.diversityDescription = '多样性不足，建议调整推荐策略';
        }

        return report;
    }

    /**
     * 获取多样性统计
     * @returns {Object} 多样性统计信息
     */
    getDiversityStats() {
        return {
            recentDishes: Array.from(this.recentDishes),
            recentCookware: Array.from(this.recentCookware.entries()),
            recentRoles: Array.from(this.recentRoles.entries()),
            diversityHistory: this.diversityHistory.slice(-10), // 最近10条记录
            currentDiversityScore: this.calculateDiversityScore(
                Array.from(this.recentDishes).map(name => ({
                    name: name,
                    role: 'unknown',
                    pot: 'unknown'
                }))
            )
        };
    }

    /**
     * 清除推荐历史（用于测试或重置）
     */
    clearHistory() {
        this.recentDishes.clear();
        this.recentCookware.clear();
        this.recentRoles.clear();
        this.diversityHistory = [];
        console.log('🗑️ 多样性控制器历史已清除');
    }

    /**
     * 添加多样性记录
     * @param {Object} record 记录对象
     */
    addDiversityRecord(record) {
        this.diversityHistory.push({
            timestamp: Date.now(),
            ...record
        });

        // 保持历史记录大小
        if (this.diversityHistory.length > 50) {
            this.diversityHistory = this.diversityHistory.slice(-50);
        }
    }

    /**
     * 检查是否需要触发多样性警告
     * @param {Array} dishes 菜品数组
     * @returns {Object|null} 警告信息，无警告则返回null
     */
    checkDiversityWarning(dishes) {
        const diversityScore = this.calculateDiversityScore(dishes);
        const warnings = [];

        if (diversityScore < 0.4) {
            warnings.push({
                type: 'low_diversity',
                message: '推荐多样性较低，建议调整偏好参数',
                severity: 'medium',
                score: diversityScore
            });
        }

        const cookwareConflicts = this.checkCookwareConflicts(dishes);
        if (cookwareConflicts.length > 0) {
            warnings.push({
                type: 'cookware_issue',
                message: cookwareConflicts[0].message,
                severity: 'low',
                details: cookwareConflicts
            });
        }

        const roleBalance = this.checkRoleBalance(dishes);
        if (roleBalance.length > 0) {
            warnings.push({
                type: 'balance_issue',
                message: roleBalance[0].message,
                severity: 'low',
                details: roleBalance
            });
        }

        return warnings.length > 0 ? {
            hasWarning: true,
            warnings: warnings,
            score: diversityScore
        } : null;
    }
}

// 单例模式
let diversityInstance = null;

module.exports = {
    /**
     * 获取多样性控制器实例
     * @returns {DiversityController} 多样性控制器实例
     */
    getInstance: function() {
        if (!diversityInstance) {
            diversityInstance = new DiversityController();
        }
        return diversityInstance;
    },

    /**
     * 创建新的多样性控制器实例（用于测试或重置）
     * @returns {DiversityController} 新的多样性控制器实例
     */
    createInstance: function() {
        return new DiversityController();
    }
};