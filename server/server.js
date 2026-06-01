const express = require('express');
const loginRouter = require("./login");
const app = express();

app.use(loginRouter);
app.listen(3000, () => {
    console.log('服务器启动成功')
    console.log('http://localhost:3000')
});