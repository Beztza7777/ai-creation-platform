require('dotenv').config();
const express = require('express');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { requestLogger } = require("./logger");
const loginRouter = require("./login");
const registerRouter = require("./register");
const sdRouter = require("./sd");
const aiRouter = require("./ai");
const worksRouter = require("./works");
const favoritesRouter = require("./favorites");
const conversationsRouter = require("./conversations");
const statsRouter = require("./stats");

const app = express();

app.use(express.json());

// 请求日志（最先注册，记录所有请求）
app.use(requestLogger);

// 静态文件服务（不限流）
app.use(express.static(path.join(__dirname, "public")));

// API 全局限流（防止滥用）
const globalLimiter = rateLimit({
    windowMs: 60 * 1000,       // 1 分钟
    max: 200,                   // 最多 200 次请求
    message: { success: false, message: "请求过于频繁，请稍后再试" },
    standardHeaders: true,
    legacyHeaders: false
});
app.use("/", globalLimiter);

// AI/云端端点严格限流（消耗付费 API key）
const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    message: { success: false, message: "AI 请求频率限制（10次/分钟），请稍后再试" },
    standardHeaders: true,
    legacyHeaders: false
});

// 路由
app.use(loginRouter);
app.use(registerRouter);
app.use("/sd", sdRouter);
app.use("/ai", aiLimiter, aiRouter);
app.use("/works", worksRouter);
app.use("/favorites", favoritesRouter);
app.use("/conversations", conversationsRouter);
app.use("/stats", statsRouter);

app.listen(3000, () => {
    console.log('服务器启动成功');
    console.log('http://localhost:3000');
    console.log('DeepSeek AI ready');
});
