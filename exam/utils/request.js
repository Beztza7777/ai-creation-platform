// exam/utils/request.js
// 基于 config.js 的 wx.request 封装，统一处理超时、错误

const config = require("../config.js");

/**
 * 发起请求
 * @param {Object} options - 同 wx.request，url 仅需传相对路径
 * @param {string} options.path - API 路径（如 "/ai/copy"）
 * @param {string} options.method - HTTP 方法
 * @param {Object} options.data - 请求数据
 * @param {number} options.timeout - 超时（毫秒），默认使用 config.defaultTimeout
 * @param {Function} options.success - 成功回调
 * @param {Function} options.fail - 失败回调
 * @param {Function} options.complete - 完成回调
 */
function request(options) {
    const {
        path,
        method = "GET",
        data,
        timeout = config.defaultTimeout,
        success,
        fail,
        complete
    } = options;

    wx.request({
        url: config.baseUrl + path,
        method,
        data,
        timeout,
        success,
        fail: fail || (() => {
            wx.showToast({ title: "服务连接失败", icon: "none" });
        }),
        complete
    });
}

module.exports = { request, config };
