const express = require("express");
const db = require("./db");
const router = express.Router();

router.get("/login", async (req, res) => {
    try {
        const { username, password } = req.query;

        const [row] = await db.query(
            "select id, username, password from users where username = ? and password = ?",
            [username, password]
        );

        if (row.length > 0) {
            res.json({
                success: true,
                message: "登录成功",
                data: {
                    id: row[0].id,
                    username: row[0].username
                }
            });
        } else {
            res.json({
                success: false,
                message: "用户名或密码错误"
            });
        }
    } catch (error) {
        console.error("登录接口错误:", error);
        res.status(500).json({
            success: false,
            message: "服务器内部错误"
        });
    }
});

module.exports = router;