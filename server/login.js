const express = require("express");
const db = require("./db");
const bcrypt = require("bcryptjs");
const router = express.Router();

/**
 * POST /login
 * 用户登录
 * Body: { username, password }
 */
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "用户名和密码不能为空"
            });
        }

        const [rows] = await db.query(
            "SELECT id, username, password FROM users WHERE username = ?",
            [username]
        );

        if (rows.length === 0) {
            return res.json({
                success: false,
                message: "用户名或密码错误"
            });
        }

        const user = rows[0];

        // bcrypt 比对（兼容旧明文密码的降级处理）
        let passwordMatch = false;
        try {
            passwordMatch = await bcrypt.compare(password, user.password);
        } catch (_) {
            // bcrypt compare 失败，尝试明文比对（旧数据兼容）
            passwordMatch = (password === user.password);
        }

        if (!passwordMatch) {
            return res.json({
                success: false,
                message: "用户名或密码错误"
            });
        }

        // 如果是旧明文密码，自动升级为哈希存储
        if (!user.password.startsWith("$2a$") && !user.password.startsWith("$2b$")) {
            const hash = await bcrypt.hash(password, 10);
            await db.query("UPDATE users SET password = ? WHERE id = ?", [hash, user.id]);
            console.log(`用户 ${username} 密码已自动升级为 bcrypt 哈希`);
        }

        res.json({
            success: true,
            message: "登录成功",
            data: {
                id: user.id,
                username: user.username
            }
        });
    } catch (error) {
        console.error("登录接口错误:", error);
        res.status(500).json({
            success: false,
            message: "服务器内部错误"
        });
    }
});

module.exports = router;
