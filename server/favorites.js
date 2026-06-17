// server/favorites.js
const express = require("express");
const router = express.Router();
const db = require("./db");

/**
 * POST /favorites
 * 添加收藏
 * Body: { user_id, work_type, work_id }
 */
router.post("/", async (req, res) => {
    try {
        const { user_id, work_type, work_id } = req.body;
        if (!user_id || !work_type || !work_id) {
            return res.status(400).json({
                success: false,
                message: "user_id, work_type, work_id 不能为空"
            });
        }

        // 检查是否已收藏
        const [existing] = await db.query(
            "SELECT id FROM favorites WHERE user_id = ? AND work_type = ? AND work_id = ?",
            [user_id, work_type, work_id]
        );
        if (existing.length > 0) {
            return res.json({ success: false, message: "已收藏过" });
        }

        const [result] = await db.query(
            "INSERT INTO favorites (user_id, work_type, work_id) VALUES (?, ?, ?)",
            [user_id, work_type, work_id]
        );

        res.json({ success: true, message: "收藏成功", data: { id: result.insertId } });
    } catch (error) {
        console.error("添加收藏错误:", error);
        res.status(500).json({ success: false, message: "收藏失败" });
    }
});

/**
 * DELETE /favorites/:id
 * 取消收藏
 */
router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { user_id } = req.query;
        if (!user_id) {
            return res.status(400).json({ success: false, message: "user_id 不能为空" });
        }
        // 验证所有权
        const [favRows] = await db.query("SELECT id FROM favorites WHERE id = ? AND user_id = ?", [id, user_id]);
        if (favRows.length === 0) {
            return res.status(404).json({ success: false, message: "收藏不存在或无权删除" });
        }
        await db.query("DELETE FROM favorites WHERE id = ?", [id]);
        res.json({ success: true, message: "取消收藏成功" });
    } catch (error) {
        console.error("取消收藏错误:", error);
        res.status(500).json({ success: false, message: "取消收藏失败" });
    }
});

/**
 * GET /favorites
 * 获取收藏列表
 * Query: ?user_id=&type=copy|image
 */
router.get("/", async (req, res) => {
    try {
        const { user_id, type } = req.query;
        if (!user_id) {
            return res.status(400).json({
                success: false,
                message: "user_id 不能为空"
            });
        }

        let rows;
        if (type === "copy") {
            [rows] = await db.query(
                `SELECT f.id AS favorite_id, f.created_at AS fav_time,
                        c.id, c.style, c.prompt, LEFT(c.content, 200) AS preview, c.content, c.created_at
                 FROM favorites f
                 JOIN copyworks c ON f.work_id = c.id AND f.work_type = 'copy'
                 WHERE f.user_id = ?
                 ORDER BY f.created_at DESC`,
                [user_id]
            );
        } else if (type === "image") {
            [rows] = await db.query(
                `SELECT f.id AS favorite_id, f.created_at AS fav_time,
                        i.id, i.prompt, i.image_url, i.created_at
                 FROM favorites f
                 JOIN imageworks i ON f.work_id = i.id AND f.work_type = 'image'
                 WHERE f.user_id = ?
                 ORDER BY f.created_at DESC`,
                [user_id]
            );
        } else {
            return res.status(400).json({
                success: false,
                message: "type 参数必须为 copy 或 image"
            });
        }

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error("获取收藏列表错误:", error);
        res.status(500).json({ success: false, message: "获取失败" });
    }
});

module.exports = router;
