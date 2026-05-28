/**
 * diet-plans 配置文件
 *
 * [INPUT]: 无依赖
 * [OUTPUT]: 对外提供所有可配置的参数
 * [POS]: diet-plans 的配置中心，统一管理所有可调整的参数
 * [PROTOCOL]: 变更时更新此文件，然后检查使用配置的代码
 */

module.exports = {
    // 算法权重配置
    weights: {
        nutrition: 0.4,      // 营养合理性权重
        flavor: 0.3,         // 口味协调性权重
        seasonal: 0.2,       // 时令优先性权重
        preference: 0.1      // 用户偏好权重
    },

    // 评分阈值配置
    thresholds: {
        minimumScore: 60,           // 最低过滤线，低于此分值的菜谱将被排除
        optimalScore: 80,            // 最优分数线，达到此分值认为是高质量推荐
        highSeasonalScore: 0.8,     // 高时令评分阈值
    },

    // 时令评分配置
    seasonal: {
        optimalMonths: 1.0,          // 最佳时令期得分
        transitionMonths: 0.7,      // 过渡期得分（±1个月缓冲期）
        offSeason: 0.3,             // 非时令期得分
        noData: 0.5,                // 无时令数据时的默认得分
        bufferMonths: 1             // 时令缓冲期（前后各1个月）
    },

    // 默认配置
    defaults: {
        location: '湖北武汉',        // 默认用餐地点
        mealStyle: '下饭菜',        // 默认饮食风格
        currentDate: new Date().toISOString().split('T')[0],  // 默认日期（今天）
        dislikedIngredients: ['折耳根', '南瓜', '大葱', '苦瓜']  // 内置忌口原料
    },

    // 性能配置
    performance: {
        maxCandidates: 5,            // 每轮最大候选菜谱数量
        cacheData: true,             // 是否启用数据缓存
        validationParallel: true,     // 是否并行执行校验
        cacheTTL: 300000             // 缓存有效期（5分钟，毫秒）
    },

    // 烹饪器具配置
    cookware: {
        supported: ['炒锅', '平底锅', '小汤锅', '蒸锅', '空气炸锅', '电砂锅'],
        diversityWeight: 0.2         // 烹饪器具多样性权重
    },

    // 偏好学习配置
    learning: {
        maxSessionHistory: 10,       // 最大会话历史记录数
        minSelectionCount: 2,        // 最小选择次数才认定为偏好
        recentDishLimit: 5,          // 记住最近推荐的菜品数量（用于多样性控制）
        personalizationWeight: 0.15  // 个性化推荐权重
    },

    // 错误处理配置
    errors: {
        logLevel: 'info',            // 日志级别：error, warn, info, debug
        enableRecovery: true,       // 是否启用自动恢复
        maxRetryAttempts: 3         // 最大重试次数
    },

    // 输入验证配置
    validation: {
        minPeople: 3,                // 最少用餐人数
        maxPeople: 20,               // 最多用餐人数
        datePattern: /^\d{4}-\d{2}-\d{2}$/,  // 日期格式正则
        maxFlavorTags: 5,           // 最大口味标签数量
        maxDislikes: 10,             // 最大忌口数量
        maxFavorites: 10            // 最大收藏数量
    }
};