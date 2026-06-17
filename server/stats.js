// server/stats.js
const express = require("express");
const router = express.Router();
const db = require("./db");

router.get("/", async (req, res) => {
    try {
        const { user_id } = req.query;
        if (!user_id) {
            return res.status(400).json({ success: false, message: "user_id 不能为空" });
        }

        const [[{ copy_count }]] = await db.query(
            "SELECT COUNT(*) AS copy_count FROM copyworks WHERE user_id = ?",
            [user_id]
        );
        const [[{ image_count }]] = await db.query(
            "SELECT COUNT(*) AS image_count FROM imageworks WHERE user_id = ?",
            [user_id]
        );
        const [[{ chat_count }]] = await db.query(
            "SELECT COUNT(DISTINCT conversation_id) AS chat_count FROM conversations WHERE user_id = ?",
            [user_id]
        );
        const [[{ fav_count }]] = await db.query(
            "SELECT COUNT(*) AS fav_count FROM favorites WHERE user_id = ?",
            [user_id]
        );

        res.json({
            success: true,
            data: { copy_count, image_count, chat_count, fav_count }
        });
    } catch (error) {
        console.error("获取统计错误:", error);
        res.status(500).json({ success: false, message: "获取失败" });
    }
});

module.exports = router;
