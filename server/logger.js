// server/logger.js
// 简单的请求日志中间件

/**
 * 请求日志中间件
 * 记录每个请求的方法、路径、响应状态和耗时
 */
function requestLogger(req, res, next) {
    const start = Date.now();
    const { method, originalUrl } = req;

    // 响应完成时记录
    res.on("finish", () => {
        const duration = Date.now() - start;
        const { statusCode } = res;
        const level = statusCode >= 500 ? "ERROR" : statusCode >= 400 ? "WARN" : "INFO";

        const timestamp = new Date().toISOString().replace("T", " ").substring(0, 19);
        console.log(`[${timestamp}] ${level} ${method} ${originalUrl} → ${statusCode} (${duration}ms)`);
    });

    next();
}

module.exports = { requestLogger };
