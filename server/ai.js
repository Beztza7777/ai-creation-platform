// server/ai.js
const express = require("express");
const router = express.Router();
const { chat, generateCopy, generateDaily } = require("./deepseek");
const db = require("./db");

/**
 * POST /ai/copy
 * 生成文案
 * Body: { style, prompt }
 */
router.post("/copy", async (req, res) => {
    try {
        const { style, prompt } = req.body;
        if (!style || !prompt) {
            return res.status(400).json({
                success: false,
                message: "style 和 prompt 不能为空"
            });
        }

        const content = await generateCopy(style, prompt);

        res.json({
            success: true,
            data: { style, prompt, content }
        });
    } catch (error) {
        console.error("AI 文案生成错误:", error);
        res.status(500).json({
            success: false,
            message: "AI 服务调用失败: " + error.message
        });
    }
});

/**
 * POST /ai/chat
 * AI 对话
 * Body: { messages, conversation_id?, user_id? }
 */
router.post("/chat", async (req, res) => {
    try {
        const { messages, conversation_id, user_id } = req.body;
        if (!messages || messages.length === 0) {
            return res.status(400).json({
                success: false,
                message: "messages 不能为空"
            });
        }

        const reply = await chat(messages);

        // 如果有 user_id，保存对话记录
        if (user_id) {
            const convId = conversation_id || `conv_${Date.now()}`;

            // 保存用户最后一条消息
            const lastUserMsg = [...messages].reverse().find(m => m.role === "user");
            if (lastUserMsg) {
                await db.query(
                    "INSERT INTO conversations (user_id, role, content, conversation_id) VALUES (?, 'user', ?, ?)",
                    [user_id, lastUserMsg.content, convId]
                );
            }

            // 保存 AI 回复
            await db.query(
                "INSERT INTO conversations (user_id, role, content, conversation_id) VALUES (?, 'assistant', ?, ?)",
                [user_id, reply, convId]
            );

            res.json({
                success: true,
                data: { reply, conversation_id: convId }
            });
        } else {
            res.json({
                success: true,
                data: { reply }
            });
        }
    } catch (error) {
        console.error("AI 对话错误:", error);
        res.status(500).json({
            success: false,
            message: "AI 服务调用失败: " + error.message
        });
    }
});

// 每日推荐缓存（避免 DeepSeek 抽风时返回 500）
let dailyCache = "";

/**
 * GET /ai/daily
 * 每日推荐
 */
router.get("/daily", async (req, res) => {
    try {
        const content = await generateDaily();
        if (content && content.length > 5) {
            dailyCache = content;  // 更新缓存
        }

        res.json({
            success: true,
            data: { content }
        });
    } catch (error) {
        console.error("每日推荐错误:", error);
        // 有缓存则返回缓存
        if (dailyCache) {
            return res.json({
                success: true,
                data: { content: dailyCache }
            });
        }
        res.status(500).json({
            success: false,
            message: "AI 服务调用失败: " + error.message
        });
    }
});

module.exports = router;
