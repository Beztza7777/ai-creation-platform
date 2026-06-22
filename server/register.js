const express = require("express");
const db = require("./db");
const bcrypt = require("bcryptjs");
const router = express.Router();

const SALT_ROUNDS = 10;

/**
 * POST /register
 * 用户注册
 * Body: { username, password }
 */
router.post("/register", async (req, res) => {
    try {
        const { username, password } = req.body;

        // 输入校验
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "用户名和密码不能为空"
            });
        }

        if (username.length < 3 || username.length > 30) {
            return res.status(400).json({
                success: false,
                message: "用户名长度需为 3-30 个字符"
            });
        }

        if (password.length < 6 || password.length > 30) {
            return res.status(400).json({
                success: false,
                message: "密码长度需为 6-30 个字符"
            });
        }

        // 哈希密码
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

        await db.query(
            "INSERT INTO users (username, password) VALUES (?, ?)",
            [username, passwordHash]
        );

        res.json({
            success: true,
            message: "注册成功"
        });
    } catch (error) {
        console.error("注册接口错误:", error);
        if (error.code === "ER_DUP_ENTRY") {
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

/**
 * POST /checkUsername
 * 检查用户名是否可用
 * Body: { username }
 */
router.post("/checkUsername", async (req, res) => {
    try {
        const { username } = req.body;
        if (!username) {
            return res.status(400).json({
                success: false,
                message: "username 不能为空"
            });
        }

        const [row] = await db.query(
            "SELECT username FROM users WHERE username = ?",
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
