// exam/config.js
// 全局配置

const config = {
    // 服务器地址（生产环境改为 HTTPS 域名）
    baseUrl: "http://127.0.0.1:3000",

    // 请求默认超时（毫秒）
    defaultTimeout: 30000,

    // AI 请求需要更长超时
    aiTimeout: 60000,

    // 图片生成超时
    imageTimeout: 120000
};

module.exports = config;
