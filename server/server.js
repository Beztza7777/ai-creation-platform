require('dotenv').config();
const express = require('express');
const path = require('path');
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

// 静态文件服务
app.use(express.static(path.join(__dirname, "public")));

// 路由
app.use(loginRouter);
app.use(registerRouter);
app.use("/sd", sdRouter);
app.use("/ai", aiRouter);
app.use("/works", worksRouter);
app.use("/favorites", favoritesRouter);
app.use("/conversations", conversationsRouter);
app.use("/stats", statsRouter);

app.listen(3000, () => {
    console.log('服务器启动成功');
    console.log('http://localhost:3000');
    console.log('DeepSeek AI ready');
});
