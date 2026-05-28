/**
 * 错误处理模块
 *
 * [INPUT]: 无依赖
 * [OUTPUT]: 对外提供标准化的错误响应创建和错误代码定义
 * [POS]: diet-plans 的错误处理中心，统一管理所有错误类型和响应格式
 * [PROTOCOL]: 变更时更新此文件，然后检查错误处理的调用
 */

/**
 * 创建标准错误响应
 * @param {string} message 错误消息
 * @param {string} code 错误代码（可选）
 * @param {Object} details 错误详情（可选）
 * @returns {Object} 标准错误响应对象
 */
module.exports.createErrorResponse = function(message, code = 'UNKNOWN_ERROR', details = {}) {
    return {
        status: 'error',
        error: {
            code: code,
            message: message,
            details: details,
            timestamp: new Date().toISOString(),
            stack: process.env.NODE_ENV === 'development' ? new Error().stack : undefined
        }
    };
};

/**
 * 常用错误代码定义
 */
module.exports.errors = {
    // 数据相关错误
    DATA_LOAD_FAILED: 'DATA_LOAD_FAILED',
    RECIPES_NOT_FOUND: 'RECIPES_NOT_FOUND',
    INVALID_RECIPE_FORMAT: 'INVALID_RECIPE_FORMAT',
    SEASONAL_DATA_MISSING: 'SEASONAL_DATA_MISSING',

    // 输入验证错误
    INVALID_PREFERENCES: 'INVALID_PREFERENCES',
    INVALID_NUM_PEOPLE: 'INVALID_NUM_PEOPLE',
    INVALID_DATE_FORMAT: 'INVALID_DATE_FORMAT',
    MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',

    // 算法错误
    NO_MATCHING_RECIPES: 'NO_MATCHING_RECIPES',
    RECIPE_VALIDATION_FAILED: 'RECIPE_VALIDATION_FAILED',
    INSUFFICIENT_CANDIDATES: 'INSUFFICIENT_CANDIDATES',

    // 系统错误
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    CONFIGURATION_ERROR: 'CONFIGURATION_ERROR',
    CACHE_ERROR: 'CACHE_ERROR',

    // 偏好处理错误
    PREFERENCE_CONFIRMATION_FAILED: 'PREFERENCE_CONFIRMATION_FAILED',
    INVALID_DISLIKE_FORMAT: 'INVALID_DISLIKE_FORMAT',
    INVALID_FAVORITE_FORMAT: 'INVALID_FAVORITE_FORMAT',

    // 特定错误
    MISSING_SEASONING: 'MISSING_SEASONING',
    INSUFFICIENT_PROTEIN: 'INSUFFICIENT_PROTEIN',
    INSUFFICIENT_VEGETABLES: 'INSUFFICIENT_VEGETABLES',
    COOKWARE_CONFLICT: 'COOKWARE_CONFLICT'
};

/**
 * 创建特定类型的错误响应
 */

// 数据加载失败
module.exports.createDataLoadError = function(details = {}) {
    return this.createErrorResponse(
        '数据加载失败，请检查数据文件是否存在且格式正确',
        this.errors.DATA_LOAD_FAILED,
        details
    );
};

// 没有找到匹配的菜谱
module.exports.createNoMatchingRecipesError = function(filters = {}) {
    return this.createErrorResponse(
        '没有找到符合您偏好的菜谱，请调整偏好设置',
        this.errors.NO_MATCHING_RECIPES,
        { filters: filters }
    );
};

// 输入验证错误
module.exports.createValidationError = function(errors) {
    return this.createErrorResponse(
        '输入参数不正确',
        this.errors.INVALID_PREFERENCES,
        { validationErrors: errors }
    );
};

// 菜品校验失败
module.exports.createRecipeValidationError = function(recipeName, issues) {
    return this.createErrorResponse(
        `菜品"${recipeName}"校验失败`,
        this.errors.RECIPE_VALIDATION_FAILED,
        { recipeName: recipeName, issues: issues }
    );
};

// 内部系统错误
module.exports.createInternalError = function(originalError, context = {}) {
    console.error('💥 系统错误:', originalError);

    return this.createErrorResponse(
        '系统内部错误，请稍后重试',
        this.errors.INTERNAL_ERROR,
        {
            originalError: originalError.message,
            context: context,
            timestamp: new Date().toISOString()
        }
    );
};

/**
 * 判断一个响应是否为错误响应
 * @param {Object} response 响应对象
 * @returns {boolean} 是否为错误响应
 */
module.exports.isErrorResponse = function(response) {
    return response && response.status === 'error';
};

/**
 * 判断一个响应是否为成功响应
 * @param {Object} response 响应对象
 * @returns {boolean} 是否为成功响应
 */
module.exports.isSuccessResponse = function(response) {
    return response && response.status === 'success';
};

/**
 * 判断一个响应是否为需要确认的响应
 * @param {Object} response 响应对象
 * @returns {boolean} 是否为需要确认的响应
 */
module.exports.isConfirmationResponse = function(response) {
    return response && response.status === 'confirmation_needed';
};

/**
 * 判断一个响应是否为校验结果的响应
 * @param {Object} response 响应对象
 * @returns {boolean} 是否为校验结果的响应
 */
module.exports.isValidationResponse = function(response) {
    return response && response.status === 'validation_results';
};

/**
 * 错误日志记录
 * @param {Error|string} error 错误对象或消息
 * @param {Object} context 上下文信息
 */
module.exports.logError = function(error, context = {}) {
    const errorInfo = typeof error === 'string' ? { message: error } : error;

    const logEntry = {
        timestamp: new Date().toISOString(),
        error: {
            message: errorInfo.message || error,
            stack: errorInfo.stack,
            code: errorInfo.code
        },
        context: context,
        environment: process.env.NODE_ENV || 'development'
    };

    console.error('🚨 diet-plans 错误:', JSON.stringify(logEntry, null, 2));

    // 可以在这里添加额外的错误处理逻辑，如发送到错误监控系统
    if (process.env.NODE_ENV === 'production') {
        // 发送到错误监控系统
        // this.sendToErrorMonitoring(logEntry);
    }
};

/**
 * 错误恢复策略
 * @param {Error} error 错误对象
 * @param {Object} context 上下文信息
 * @returns {Object} 降级的响应对象
 */
module.exports.recoverFromError = function(error, context = {}) {
    this.logError(error, context);

    // 根据错误类型选择恢复策略
    switch (error.code || 'UNKNOWN_ERROR') {
        case this.errors.DATA_LOAD_FAILED:
            return this.createDataLoadError(context);

        case this.errors.NO_MATCHING_RECIPES:
            // 尝试使用更宽松的搜索条件
            return this.createNoMatchingRecipesError({
                ...context,
                message: '已放宽搜索条件，但仍未找到匹配菜谱'
            });

        case this.errors.INVALID_PREFERENCES:
            // 提供输入格式建议
            return this.createValidationError([
                {
                    field: 'num_people',
                    message: '用餐人数必须是3-20之间的数字'
                },
                {
                    field: 'current_date',
                    message: '日期格式应为 YYYY-MM-DD'
                }
            ]);

        default:
            // 默认恢复策略：返回系统错误
            return this.createInternalError(error, context);
    }
};