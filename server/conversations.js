// server/conversations.js
const express = require("express");
const router = express.Router();
const db = require("./db");

router.get("/", async (req, res) => {
    try {
        const { user_id } = req.query;
        if (!user_id) {
            return res.status(400).json({ success: false, message: "user_id 不能为空" });
        }

        const [rows] = await db.query(
            `SELECT conversation_id,
                    (SELECT content FROM conversations c2 WHERE c2.conversation_id = c.conversation_id AND role = 'user' ORDER BY created_at ASC LIMIT 1) AS title,
                    COUNT(*) AS msg_count,
                    MAX(created_at) AS last_time
             FROM conversations c
             WHERE user_id = ?
             GROUP BY conversation_id
             ORDER BY last_time DESC`,
            [user_id]
        );

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error("获取对话列表错误:", error);
        res.status(500).json({ success: false, message: "获取失败" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { user_id } = req.query;
        if (!user_id) {
            return res.status(400).json({ success: false, message: "user_id 不能为空" });
        }

        const [rows] = await db.query(
            "SELECT * FROM conversations WHERE user_id = ? AND conversation_id = ? ORDER BY created_at ASC",
            [user_id, id]
        );

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error("获取会话详情错误:", error);
        res.status(500).json({ success: false, message: "获取失败" });
    }
});

module.exports = router;
