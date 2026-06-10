const express = require('express');
const loginRouter = require("./login");
const registerRouter = require("./register");
const app = express();

app.use(express.json());

app.use(loginRouter);
app.use(registerRouter);
app.listen(3000, () => {
    console.log('服务器启动成功')
    console.log('http://localhost:3000')
});