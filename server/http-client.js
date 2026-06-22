// server/http-client.js
// 替代 fetch 的 HTTP 客户端（使用 Node.js 原生 http/https 模块）
// 原因：当前环境的 fetch/undici 有连接问题

const http = require("http");
const https = require("https");

/**
 * 发起 HTTP/HTTPS 请求
 * @param {string} urlStr - 完整 URL
 * @param {Object} options
 * @param {string} options.method - HTTP 方法
 * @param {Object} options.headers - 请求头
 * @param {string} options.body - 请求体（JSON 字符串或普通文本）
 * @param {number} options.timeout - 超时毫秒数
 * @returns {Promise<{statusCode: number, headers: Object, body: string, json: Function}>}
 */
function request(urlStr, options = {}) {
    return new Promise((resolve, reject) => {
        const { method = "GET", headers = {}, body, timeout = 30000 } = options;
        const url = new URL(urlStr);
        const mod = url.protocol === "https:" ? https : http;

        const reqOpts = {
            hostname: url.hostname,
            port: url.port || (url.protocol === "https:" ? 443 : 80),
            path: url.pathname + url.search,
            method,
            headers
        };

        let settled = false; // 防止双重 resolve/reject

        const req = mod.request(reqOpts, (res) => {
            const chunks = [];
            res.on("data", c => chunks.push(c));
            res.on("end", () => {
                settled = true;
                const bodyStr = Buffer.concat(chunks).toString("utf-8");
                resolve({
                    statusCode: res.statusCode,
                    headers: res.headers,
                    body: bodyStr,
                    ok: res.statusCode >= 200 && res.statusCode < 300,
                    json() {
                        return JSON.parse(bodyStr);
                    },
                    text() {
                        return bodyStr;
                    }
                });
            });
        });

        // 关键：用 setTimeout 而非 http.request 的 timeout 选项
        // 后者仅在 Node.js 17+ 支持，旧版本静默忽略导致请求永远挂起
        req.setTimeout(timeout);

        req.on("timeout", () => {
            if (!settled) {
                settled = true;
                req.destroy();
                reject(new Error(`HTTP 请求超时（${timeout / 1000}秒）`));
            }
        });

        req.on("error", (e) => {
            if (!settled) {
                settled = true;
                reject(new Error(`HTTP 请求失败: ${e.message}`));
            }
        });

        if (body) {
            req.write(body);
        }
        req.end();
    });
}

/**
 * 发起 GET 请求
 */
function get(urlStr, options = {}) {
    return request(urlStr, { ...options, method: "GET" });
}

/**
 * 发起 POST 请求（自动 JSON.stringify body）
 */
function post(urlStr, body, options = {}) {
    const bodyStr = typeof body === "string" ? body : JSON.stringify(body);
    const mergedHeaders = {
        "Content-Type": "application/json",
        ...options.headers
    };
    if (typeof body !== "string") {
        mergedHeaders["Content-Length"] = Buffer.byteLength(bodyStr);
    }
    return request(urlStr, { ...options, method: "POST", body: bodyStr, headers: mergedHeaders });
}

module.exports = { request, get, post };
