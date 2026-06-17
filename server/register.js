const express = require("express");
const db = require("./db");
const router = express.Router();

router.get("/register",async(req,res) =>{
    const {username,password} = req.query;
    try{
        await db.query(
            "insert into users(username,password) values(?, ?)",
            [username, password]
        );
        res.json({
            success: true,
            message: "注册成功"
        });
    }catch(error){
        console.error("注册接口错误:", error);
        // 判断是否为唯一键冲突（用户名重复）
        if (error.code === 'ER_DUP_ENTRY') {
            res.json({
                success: false,
                message: "用户名已存在"
            });
        } else {
            res.status(500).json({
                success: false,
                message: "服务器内部错误"
            });
        }
    }
});

router.get("/checkUsername",async(req,res) =>{
    try {
        const { username } = req.query;
        const [row] = await db.query(
            "select username from users where username = ?",
            [username]
        );

        if (row.length > 0) {
            res.json({
                success: false,
                message: "用户名已被占用"
            });
        } else {
            res.json({
                success: true,
                message: "用户名可用"
            });
        }
    } catch (error) {
        console.error("检查用户名接口错误:", error);
        res.status(500).json({
            success: false,
            message: "服务器内部错误"
        });
    }
});

module.exports = router;
