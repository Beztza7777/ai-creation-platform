# AI 创作工具微信小程序 — 实现计划

> **For agentic workers:** 使用 subagent-driven-development 或 executing-plans 逐任务实现。步骤使用 `- [ ]` 勾选语法追踪进度。

**目标:** 在现有登录/注册系统之上，新增 AI 文案生成、AI 图片生成、AI 聊天、作品管理、收藏管理和每日推荐功能。

**架构:** Express 后端新增 DeepSeek API 封装 + 5 个路由模块 + 4 张 MySQL 表。小程序端新增 1 个 Tab 页（创作）+ 4 个独立页 + 改造首页和我的页。

**技术栈:** Node.js/Express + MySQL(mysql2) + DeepSeek API + Stable Diffusion WebUI + 微信小程序原生框架

---

## 文件结构预览

### 服务端新建文件
```
server/deepseek.js        — DeepSeek API 封装
server/ai.js              — AI 路由（文案/聊天/每日推荐）
server/works.js           — 作品 CRUD 路由
server/favorites.js       — 收藏路由
server/conversations.js   — 对话历史路由
server/stats.js           — 使用统计路由
server/init-db.js         — 初始化建表脚本（一次性运行）
```

### 服务端修改文件
```
server/server.js          — 注册新路由
server/login.js           — 返回 user_id
```

### 小程序新建文件
```
exam/pages/create/create.js
exam/pages/create/create.wxml
exam/pages/create/create.wxss
exam/pages/create/create.json
exam/pages/chat/chat.js
exam/pages/chat/chat.wxml
exam/pages/chat/chat.wxss
exam/pages/chat/chat.json
exam/pages/works/works.js
exam/pages/works/works.wxml
exam/pages/works/works.wxss
exam/pages/works/works.json
exam/pages/favorites/favorites.js
exam/pages/favorites/favorites.wxml
exam/pages/favorites/favorites.wxss
exam/pages/favorites/favorites.json
exam/pages/chat-history/chat-history.js
exam/pages/chat-history/chat-history.wxml
exam/pages/chat-history/chat-history.wxss
exam/pages/chat-history/chat-history.json
```

### 小程序修改文件
```
exam/app.json                             — 新增页面路由和 Tab
exam/pages/index/index.js                 — 登录成功后存储用户信息
exam/pages/home/home.js                   — 每日推荐 + 快捷入口 + 最近作品
exam/pages/home/home.wxml                 — 首页 UI
exam/pages/home/home.wxss                 — 首页样式
exam/pages/my/my.js                       — 个人中心 + 统计
exam/pages/my/my.wxml                     — 我的页 UI
exam/pages/my/my.wxss                     — 我的页样式
```

---

## Phase 1: 数据库建表

### Task 1: 运行建表脚本

**文件:**
- Create: `server/init-db.js`

- [ ] **Step 1: 编写建表脚本**

```js
// server/init-db.js
const db = require("./db");

async function init() {
    try {
        // 文案作品表
        await db.query(`
            CREATE TABLE IF NOT EXISTS copyworks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                style VARCHAR(50),
                prompt VARCHAR(500),
                content TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log("copyworks 表创建成功");

        // 图片作品表
        await db.query(`
            CREATE TABLE IF NOT EXISTS imageworks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                prompt VARCHAR(1000),
                negative_prompt VARCHAR(500),
                image_url VARCHAR(500),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log("imageworks 表创建成功");

        // 收藏表
        await db.query(`
            CREATE TABLE IF NOT EXISTS favorites (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                work_type ENUM('copy','image') NOT NULL,
                work_id INT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log("favorites 表创建成功");

        // AI 对话记录表
        await db.query(`
            CREATE TABLE IF NOT EXISTS conversations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                role ENUM('user','assistant') NOT NULL,
                content TEXT NOT NULL,
                conversation_id VARCHAR(50) NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log("conversations 表创建成功");

        console.log("所有表创建完毕");
        process.exit(0);
    } catch (err) {
        console.error("建表失败:", err);
        process.exit(1);
    }
}

init();
```

- [ ] **Step 2: 运行建表脚本**

```bash
cd server && node init-db.js
```

预期输出：所有表创建成功（或已存在则不报错）

- [ ] **Step 3: 提交**

```bash
git add server/init-db.js
git commit -m "feat: 添加数据库建表脚本"
```

---

## Phase 2: DeepSeek API 封装

### Task 2: 创建 DeepSeek 客户端

**文件:**
- Create: `server/deepseek.js`

- [ ] **Step 1: 编写 DeepSeek 封装模块**

```js
// server/deepseek.js
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || "你的API_KEY";
const DEEPSEEK_BASE = "https://api.deepseek.com/v1";

/**
 * 调用 DeepSeek Chat API
 * @param {Array} messages - 消息数组 [{role, content}]
 * @param {Object} options - 可选参数 {temperature, max_tokens}
 * @returns {string} AI 回复内容
 */
async function chat(messages, options = {}) {
    const { temperature = 0.7, max_tokens = 2000 } = options;

    const response = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
            model: "deepseek-chat",
            messages,
            temperature,
            max_tokens
        })
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`DeepSeek API 错误 (${response.status}): ${err}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

/**
 * 生成文案
 * @param {string} style - 文案类型
 * @param {string} prompt - 用户输入的主题/关键词
 * @returns {string} 生成的文案
 */
async function generateCopy(style, prompt) {
    const systemPrompts = {
        "朋友圈文案": "你是一个朋友圈文案高手，擅长写有趣、有共鸣的朋友圈文案。根据用户主题生成 2-3 条不同风格的文案，每条用分隔线隔开。语言自然接地气。",
        "广告语": "你是一个资深广告文案策划，擅长撰写吸引人的广告语和营销文案。请根据用户的产品/主题生成 2-3 条不同角度的广告文案，每条用分隔线隔开。",
        "诗歌": "你是一个诗人，擅长写现代诗和古风诗词。请根据用户主题创作 1-2 首优美的诗歌。",
        "自定义": "你是一个全能的文字创作者，请根据用户的要求自由创作。"
    };

    const systemMsg = systemPrompts[style] || systemPrompts["自定义"];
    const messages = [
        { role: "system", content: systemMsg },
        { role: "user", content: prompt }
    ];

    return chat(messages, { temperature: 0.8, max_tokens: 2000 });
}

/**
 * 生成每日推荐
 * @returns {string} 每日一句文案
 */
async function generateDaily() {
    const messages = [
        {
            role: "system",
            content: "你是一个温暖治愈的生活博主。每天给用户分享一句励志或治愈的文案，配合一段简短温暖的解读（50字以内）。输出格式：第一行是文案本身，第二行是简短解读。"
        },
        {
            role: "user",
            content: "请给我今天的每日一句。"
        }
    ];

    return chat(messages, { temperature: 0.9, max_tokens: 500 });
}

module.exports = { chat, generateCopy, generateDaily };
```

- [ ] **Step 2: 提交**

```bash
git add server/deepseek.js
git commit -m "feat: 添加 DeepSeek API 封装模块"
```

---

## Phase 3: 服务端 API 路由

### Task 3: AI 路由 — 文案生成 / AI 聊天 / 每日推荐

**文件:**
- Create: `server/ai.js`

- [ ] **Step 1: 编写 AI 路由**

```js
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
router.post("/ai/copy", async (req, res) => {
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
router.post("/ai/chat", async (req, res) => {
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

/**
 * GET /ai/daily
 * 每日推荐
 */
router.get("/ai/daily", async (req, res) => {
    try {
        const content = await generateDaily();

        res.json({
            success: true,
            data: { content }
        });
    } catch (error) {
        console.error("每日推荐错误:", error);
        res.status(500).json({
            success: false,
            message: "AI 服务调用失败: " + error.message
        });
    }
});

module.exports = router;
```

- [ ] **Step 2: 提交**

```bash
git add server/ai.js
git commit -m "feat: 添加 AI 路由（文案生成/聊天/每日推荐）"
```

---

### Task 4: 作品路由 — 文案和图片 CRUD

**文件:**
- Create: `server/works.js`

- [ ] **Step 1: 编写作品路由**

```js
// server/works.js
const express = require("express");
const router = express.Router();
const db = require("./db");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const SD_API = "http://127.0.0.1:7860";

// ==================== 文案作品 ====================

/**
 * POST /works/copy
 * 保存文案作品
 * Body: { user_id, style, prompt, content }
 */
router.post("/works/copy", async (req, res) => {
    try {
        const { user_id, style, prompt, content } = req.body;
        if (!user_id || !content) {
            return res.status(400).json({
                success: false,
                message: "user_id 和 content 不能为空"
            });
        }

        const [result] = await db.query(
            "INSERT INTO copyworks (user_id, style, prompt, content) VALUES (?, ?, ?, ?)",
            [user_id, style || "自定义", prompt || "", content]
        );

        res.json({
            success: true,
            message: "保存成功",
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error("保存文案错误:", error);
        res.status(500).json({ success: false, message: "保存失败" });
    }
});

/**
 * GET /works/copy
 * 获取文案列表
 * Query: ?user_id=&page=1&size=10
 */
router.get("/works/copy", async (req, res) => {
    try {
        const { user_id, page = 1, size = 10 } = req.query;
        if (!user_id) {
            return res.status(400).json({
                success: false,
                message: "user_id 不能为空"
            });
        }

        const offset = (parseInt(page) - 1) * parseInt(size);
        const [rows] = await db.query(
            "SELECT id, user_id, style, prompt, LEFT(content, 200) AS preview, content, created_at FROM copyworks WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?",
            [user_id, parseInt(size), offset]
        );
        const [[{ total }]] = await db.query(
            "SELECT COUNT(*) AS total FROM copyworks WHERE user_id = ?",
            [user_id]
        );

        res.json({
            success: true,
            data: { list: rows, total, page: parseInt(page), size: parseInt(size) }
        });
    } catch (error) {
        console.error("获取文案列表错误:", error);
        res.status(500).json({ success: false, message: "获取失败" });
    }
});

/**
 * DELETE /works/copy/:id
 * 删除文案
 */
router.delete("/works/copy/:id", async (req, res) => {
    try {
        const { id } = req.params;
        await db.query("DELETE FROM copyworks WHERE id = ?", [id]);
        await db.query("DELETE FROM favorites WHERE work_type = 'copy' AND work_id = ?", [id]);
        res.json({ success: true, message: "删除成功" });
    } catch (error) {
        console.error("删除文案错误:", error);
        res.status(500).json({ success: false, message: "删除失败" });
    }
});

// ==================== 图片作品 ====================

/**
 * POST /works/image
 * 生成图片并保存
 * Body: { user_id, prompt, negative_prompt? }
 */
router.post("/works/image", async (req, res) => {
    try {
        const { user_id, prompt, negative_prompt = "" } = req.body;
        if (!user_id || !prompt) {
            return res.status(400).json({
                success: false,
                message: "user_id 和 prompt 不能为空"
            });
        }

        // 调用 SD API 生成图片
        const sdResp = await fetch(`${SD_API}/sdapi/v1/txt2img`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                prompt,
                negative_prompt,
                steps: 20,
                width: 512,
                height: 512,
                cfg_scale: 7,
                sampler_name: "Euler a"
            })
        });

        const sdData = await sdResp.json();

        if (!sdData.images || sdData.images.length === 0) {
            return res.json({ success: false, message: "SD 未返回图片" });
        }

        // 保存图片文件
        const filename = `ws_${Date.now()}_${crypto.randomBytes(4).toString("hex")}.png`;
        const filepath = path.join(__dirname, "public", "sd_images", filename);
        const dir = path.dirname(filepath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const base64Data = sdData.images[0].replace(/^data:image\/\w+;base64,/, "");
        fs.writeFileSync(filepath, base64Data, "base64");

        const imageUrl = `/sd_images/${filename}`;

        // 写入数据库
        const [result] = await db.query(
            "INSERT INTO imageworks (user_id, prompt, negative_prompt, image_url) VALUES (?, ?, ?, ?)",
            [user_id, prompt, negative_prompt, imageUrl]
        );

        res.json({
            success: true,
            message: "生成成功",
            data: { id: result.insertId, image_url: imageUrl }
        });
    } catch (error) {
        console.error("生成图片错误:", error);
        res.status(500).json({ success: false, message: "生成失败: " + error.message });
    }
});

/**
 * GET /works/image
 * 获取图片列表
 * Query: ?user_id=&page=1&size=10
 */
router.get("/works/image", async (req, res) => {
    try {
        const { user_id, page = 1, size = 10 } = req.query;
        if (!user_id) {
            return res.status(400).json({
                success: false,
                message: "user_id 不能为空"
            });
        }

        const offset = (parseInt(page) - 1) * parseInt(size);
        const [rows] = await db.query(
            "SELECT * FROM imageworks WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?",
            [user_id, parseInt(size), offset]
        );
        const [[{ total }]] = await db.query(
            "SELECT COUNT(*) AS total FROM imageworks WHERE user_id = ?",
            [user_id]
        );

        res.json({
            success: true,
            data: { list: rows, total, page: parseInt(page), size: parseInt(size) }
        });
    } catch (error) {
        console.error("获取图片列表错误:", error);
        res.status(500).json({ success: false, message: "获取失败" });
    }
});

/**
 * DELETE /works/image/:id
 * 删除图片
 */
router.delete("/works/image/:id", async (req, res) => {
    try {
        const { id } = req.params;
        // 查询图片路径
        const [rows] = await db.query("SELECT image_url FROM imageworks WHERE id = ?", [id]);
        if (rows.length > 0) {
            // 删除文件
            const filepath = path.join(__dirname, "public", rows[0].image_url);
            if (fs.existsSync(filepath)) {
                fs.unlinkSync(filepath);
            }
        }
        await db.query("DELETE FROM imageworks WHERE id = ?", [id]);
        await db.query("DELETE FROM favorites WHERE work_type = 'image' AND work_id = ?", [id]);
        res.json({ success: true, message: "删除成功" });
    } catch (error) {
        console.error("删除图片错误:", error);
        res.status(500).json({ success: false, message: "删除失败" });
    }
});

module.exports = router;
```

- [ ] **Step 2: 提交**

```bash
git add server/works.js
git commit -m "feat: 添加作品路由（文案/图片 CRUD）"
```

---

### Task 5: 收藏路由

**文件:**
- Create: `server/favorites.js`

- [ ] **Step 1: 编写收藏路由**

```js
// server/favorites.js
const express = require("express");
const router = express.Router();
const db = require("./db");

/**
 * POST /favorites
 * 添加收藏
 * Body: { user_id, work_type, work_id }
 */
router.post("/favorites", async (req, res) => {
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
router.delete("/favorites/:id", async (req, res) => {
    try {
        const { id } = req.params;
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
router.get("/favorites", async (req, res) => {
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
```

- [ ] **Step 2: 提交**

```bash
git add server/favorites.js
git commit -m "feat: 添加收藏路由"
```

---

### Task 6: 对话历史路由 + 统计路由

**文件:**
- Create: `server/conversations.js`
- Create: `server/stats.js`

- [ ] **Step 1: 编写对话历史路由**

```js
// server/conversations.js
const express = require("express");
const router = express.Router();
const db = require("./db");

/**
 * GET /conversations
 * 获取用户的对话历史列表（按会话分组）
 * Query: ?user_id=
 */
router.get("/conversations", async (req, res) => {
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

/**
 * GET /conversations/:id
 * 获取某个会话的完整消息
 * Query: ?user_id=
 */
router.get("/conversations/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { user_id } = req.query;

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
```

- [ ] **Step 2: 编写统计路由**

```js
// server/stats.js
const express = require("express");
const router = express.Router();
const db = require("./db");

/**
 * GET /stats
 * 获取用户使用统计
 * Query: ?user_id=
 */
router.get("/stats", async (req, res) => {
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
            data: {
                copy_count,
                image_count,
                chat_count,
                fav_count
            }
        });
    } catch (error) {
        console.error("获取统计错误:", error);
        res.status(500).json({ success: false, message: "获取失败" });
    }
});

module.exports = router;
```

- [ ] **Step 3: 提交**

```bash
git add server/conversations.js server/stats.js
git commit -m "feat: 添加对话历史路由和统计路由"
```

---

### Task 7: 更新 server.js 和 login.js

**文件:**
- Modify: `server/server.js`
- Modify: `server/login.js`

- [ ] **Step 1: 更新 server.js 注册新路由**

将 `server/server.js` 改为：

```js
const express = require('express');
const path = require('path');
const loginRouter = require("./login");
const registerRouter = require("./register");
const sdRouter = require("./sd");
const aiRouter = require("./ai");
const worksRouter = require("./works");
const favoritesRouter = require("./favorites");
const conversationsRouter = require("./conversations");
const statsRouter = require("./stats");

const app = express();

app.use(express.json());

// 静态文件服务
app.use(express.static(path.join(__dirname, "public")));

// 路由
app.use(loginRouter);
app.use(registerRouter);
app.use("/sd", sdRouter);
app.use("/ai", aiRouter);
app.use("/works", worksRouter);
app.use("/favorites", favoritesRouter);
app.use("/conversations", conversationsRouter);
app.use("/stats", statsRouter);

app.listen(3000, () => {
    console.log('服务器启动成功');
    console.log('http://localhost:3000');
    console.log('DeepSeek AI ready');
});
```

- [ ] **Step 2: 更新 login.js 返回 user_id**

修改 `server/login.js` 中查询和成功返回部分：

```js
// 将查询改为返回 id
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
}
```

- [ ] **Step 3: 提交**

```bash
git add server/server.js server/login.js
git commit -m "feat: 注册新路由，登录接口返回用户ID"
```

---

## Phase 4: 小程序前端 — 登录优化

### Task 8: 登录成功后存储用户信息

**文件:**
- Modify: `exam/pages/index/index.js`

- [ ] **Step 1: 修改登录成功回调**

将 `exam/pages/index/index.js` 中 login 函数的 success 回调改为：

```js
success: function(res){
    if(res.data.success){
        // 存储用户信息
        wx.setStorageSync('user', {
            id: res.data.data.id,
            username: res.data.data.username
        });
        wx.switchTab({
            url:"/pages/home/home"
        });
    }else{
        wx.showToast({
            title: res.data.message,
            icon: "none"
        });
    }
}
```

- [ ] **Step 2: 提交**

```bash
git add exam/pages/index/index.js
git commit -m "feat: 登录成功后存储用户信息到本地"
```

---

## Phase 5: 小程序前端 — 首页改造

### Task 9: 首页 — 每日推荐 + 快捷入口 + 最近作品

**文件:**
- Modify: `exam/pages/home/home.js`
- Modify: `exam/pages/home/home.wxml`
- Modify: `exam/pages/home/home.wxss`

- [ ] **Step 1: 编写首页 JS**

```js
// exam/pages/home/home.js
Page({
    data: {
        dailyText: "",
        dailyDesc: "",
        recentWorks: [],
        user: null
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.switchTab({ url: '/pages/index/index' });
            return;
        }
        this.setData({ user });
        this.loadDaily();
        this.loadRecentWorks();
    },

    // 加载每日推荐
    loadDaily() {
        wx.request({
            url: 'http://127.0.0.1:3000/ai/daily',
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    const lines = res.data.data.content.split('\n').filter(l => l.trim());
                    this.setData({
                        dailyText: lines[0] || '',
                        dailyDesc: lines[1] || ''
                    });
                }
            },
            fail: () => {
                this.setData({
                    dailyText: '今天也是充满创造力的一天 ✨',
                    dailyDesc: '打开创作工具，释放你的灵感'
                });
            }
        });
    },

    // 加载最近作品
    loadRecentWorks() {
        const user = this.data.user;
        if (!user) return;

        const recent = [];

        // 获取最近3条文案
        wx.request({
            url: `http://127.0.0.1:3000/works/copy?user_id=${user.id}&page=1&size=3`,
            method: 'GET',
            success: (res) => {
                if (res.data.success && res.data.data.list.length > 0) {
                    res.data.data.list.forEach(item => {
                        recent.push({
                            type: 'copy',
                            id: item.id,
                            content: item.preview || item.content,
                            time: item.created_at
                        });
                    });
                    // 按时间排序
                    recent.sort((a, b) => new Date(b.time) - new Date(a.time));
                    this.setData({ recentWorks: recent.slice(0, 3) });
                }
            }
        });

        // 获取最近3条图片
        wx.request({
            url: `http://127.0.0.1:3000/works/image?user_id=${user.id}&page=1&size=3`,
            method: 'GET',
            success: (res) => {
                if (res.data.success && res.data.data.list.length > 0) {
                    res.data.data.list.forEach(item => {
                        recent.push({
                            type: 'image',
                            id: item.id,
                            image_url: item.image_url,
                            prompt: item.prompt,
                            time: item.created_at
                        });
                    });
                    recent.sort((a, b) => new Date(b.time) - new Date(a.time));
                    this.setData({ recentWorks: recent.slice(0, 3) });
                }
            }
        });
    },

    // 刷新每日推荐
    refreshDaily() {
        this.loadDaily();
    },

    // 跳转
    goToCreate() {
        wx.switchTab({ url: '/pages/create/create' });
    },
    goToChat() {
        wx.navigateTo({ url: '/pages/chat/chat' });
    },
    goToWorks() {
        wx.navigateTo({ url: '/pages/works/works' });
    }
});
```

- [ ] **Step 2: 编写首页 WXML**

```xml
<!-- exam/pages/home/home.wxml -->
<scroll-view class="page" scroll-y>
    <!-- 每日推荐卡片 -->
    <view class="daily-card">
        <view class="daily-header">
            <text class="daily-title">📅 每日推荐</text>
            <text class="daily-refresh" bindtap="refreshDaily">🔄 换一句</text>
        </view>
        <view class="daily-content">
            <text class="daily-text">{{dailyText}}</text>
            <text class="daily-desc">{{dailyDesc}}</text>
        </view>
    </view>

    <!-- 快捷入口 -->
    <view class="quick-entries">
        <view class="entry-item" bindtap="goToCreate">
            <text class="entry-icon">✍️</text>
            <text class="entry-label">文案生成</text>
        </view>
        <view class="entry-item" bindtap="goToCreate">
            <text class="entry-icon">🎨</text>
            <text class="entry-label">图片生成</text>
        </view>
        <view class="entry-item" bindtap="goToChat">
            <text class="entry-icon">💬</text>
            <text class="entry-label">AI 聊天</text>
        </view>
        <view class="entry-item" bindtap="goToWorks">
            <text class="entry-icon">📂</text>
            <text class="entry-label">我的作品</text>
        </view>
    </view>

    <!-- 最近作品 -->
    <view class="recent-section" wx:if="{{recentWorks.length > 0}}">
        <view class="section-header">
            <text class="section-title">📝 最近作品</text>
            <text class="section-more" bindtap="goToWorks">查看全部 →</text>
        </view>
        <view class="recent-list">
            <view class="recent-item" wx:for="{{recentWorks}}" wx:key="id">
                <image wx:if="{{item.type === 'image'}}" src="http://127.0.0.1:3000{{item.image_url}}" mode="aspectFill" class="recent-img" />
                <text wx:else class="recent-preview">{{item.content}}</text>
            </view>
        </view>
    </view>

    <view class="empty-works" wx:else>
        <text class="empty-text">还没有作品，快去创作吧 ✨</text>
    </view>
</scroll-view>
```

- [ ] **Step 3: 编写首页 WXSS**

```css
/* exam/pages/home/home.wxss */
.page {
    padding: 20rpx;
    background: #f5f5f5;
    min-height: 100vh;
}

/* 每日推荐 */
.daily-card {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 20rpx;
    padding: 30rpx;
    margin-bottom: 30rpx;
    color: #fff;
}
.daily-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;
}
.daily-title {
    font-size: 28rpx;
    font-weight: bold;
}
.daily-refresh {
    font-size: 24rpx;
    opacity: 0.8;
}
.daily-content {
    padding: 10rpx 0;
}
.daily-text {
    font-size: 36rpx;
    font-weight: bold;
    display: block;
    margin-bottom: 12rpx;
    line-height: 1.5;
}
.daily-desc {
    font-size: 26rpx;
    opacity: 0.9;
}

/* 快捷入口 */
.quick-entries {
    display: flex;
    justify-content: space-between;
    margin-bottom: 30rpx;
}
.entry-item {
    width: 160rpx;
    height: 160rpx;
    background: #fff;
    border-radius: 20rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.05);
}
.entry-icon {
    font-size: 48rpx;
    margin-bottom: 12rpx;
}
.entry-label {
    font-size: 24rpx;
    color: #666;
}

/* 最近作品 */
.recent-section {
    background: #fff;
    border-radius: 20rpx;
    padding: 24rpx;
}
.section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;
}
.section-title {
    font-size: 30rpx;
    font-weight: bold;
}
.section-more {
    font-size: 24rpx;
    color: #667eea;
}
.recent-item {
    padding: 16rpx 0;
    border-bottom: 1rpx solid #f0f0f0;
}
.recent-item:last-child {
    border-bottom: none;
}
.recent-img {
    width: 100%;
    height: 200rpx;
    border-radius: 12rpx;
}
.recent-preview {
    font-size: 28rpx;
    color: #333;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
}

.empty-works {
    text-align: center;
    padding: 60rpx 0;
}
.empty-text {
    font-size: 28rpx;
    color: #999;
}
```

- [ ] **Step 4: 提交**

```bash
git add exam/pages/home/
git commit -m "feat: 首页改造 — 每日推荐/快捷入口/最近作品"
```

---

## Phase 6: 小程序前端 — 创作页

### Task 10: 创作页 — 文案生成 + 图片生成

**文件:**
- Create: `exam/pages/create/create.js`
- Create: `exam/pages/create/create.wxml`
- Create: `exam/pages/create/create.wxss`
- Create: `exam/pages/create/create.json`

- [ ] **Step 1: 编写创作页 JS**

```js
// exam/pages/create/create.js
Page({
    data: {
        tabIndex: 0,          // 0=文案, 1=图片
        tabs: ['文案生成', '图片生成'],

        // 文案相关
        styles: ['朋友圈文案', '广告语', '诗歌', '自定义'],
        styleIndex: 0,
        copyPrompt: '',
        copyResult: '',
        copyLoading: false,

        // 图片相关
        imgPrompt: '',
        imgNegative: '',
        imgResult: '',
        imgLoading: false,

        user: null
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.switchTab({ url: '/pages/index/index' });
            return;
        }
        this.setData({ user });
    },

    // Tab 切换
    switchTab(e) {
        this.setData({ tabIndex: parseInt(e.currentTarget.dataset.index) });
    },

    // 文案类型选择
    selectStyle(e) {
        this.setData({ styleIndex: parseInt(e.currentTarget.dataset.index) });
    },

    // 输入文案关键词
    onCopyInput(e) {
        this.setData({ copyPrompt: e.detail.value });
    },

    // 生成文案
    generateCopy() {
        if (!this.data.copyPrompt.trim()) {
            wx.showToast({ title: '请输入主题或关键词', icon: 'none' });
            return;
        }
        this.setData({ copyLoading: true, copyResult: '' });

        wx.request({
            url: 'http://127.0.0.1:3000/ai/copy',
            method: 'POST',
            data: {
                style: this.data.styles[this.data.styleIndex],
                prompt: this.data.copyPrompt
            },
            success: (res) => {
                if (res.data.success) {
                    this.setData({ copyResult: res.data.data.content });
                } else {
                    wx.showToast({ title: res.data.message, icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '服务连接失败', icon: 'none' });
            },
            complete: () => {
                this.setData({ copyLoading: false });
            }
        });
    },

    // 保存文案
    saveCopy() {
        wx.request({
            url: 'http://127.0.0.1:3000/works/copy',
            method: 'POST',
            data: {
                user_id: this.data.user.id,
                style: this.data.styles[this.data.styleIndex],
                prompt: this.data.copyPrompt,
                content: this.data.copyResult
            },
            success: (res) => {
                if (res.data.success) {
                    wx.showToast({ title: '已保存', icon: 'success' });
                }
            },
            fail: () => {
                wx.showToast({ title: '保存失败', icon: 'none' });
            }
        });
    },

    // 复制文案
    copyText() {
        wx.setClipboardData({
            data: this.data.copyResult,
            success: () => {
                wx.showToast({ title: '已复制', icon: 'success' });
            }
        });
    },

    // 收藏文案
    favCopy() {
        // 先保存再收藏
        wx.request({
            url: 'http://127.0.0.1:3000/works/copy',
            method: 'POST',
            data: {
                user_id: this.data.user.id,
                style: this.data.styles[this.data.styleIndex],
                prompt: this.data.copyPrompt,
                content: this.data.copyResult
            },
            success: (res) => {
                if (res.data.success) {
                    const workId = res.data.data.id;
                    wx.request({
                        url: 'http://127.0.0.1:3000/favorites',
                        method: 'POST',
                        data: {
                            user_id: this.data.user.id,
                            work_type: 'copy',
                            work_id: workId
                        },
                        success: (r) => {
                            if (r.data.success) {
                                wx.showToast({ title: '已收藏', icon: 'success' });
                            } else {
                                wx.showToast({ title: r.data.message, icon: 'none' });
                            }
                        }
                    });
                }
            }
        });
    },

    // ==================== 图片生成 ====================

    onImgPromptInput(e) {
        this.setData({ imgPrompt: e.detail.value });
    },
    onImgNegativeInput(e) {
        this.setData({ imgNegative: e.detail.value });
    },

    // 生成图片
    generateImage() {
        if (!this.data.imgPrompt.trim()) {
            wx.showToast({ title: '请输入图片描述词', icon: 'none' });
            return;
        }
        this.setData({ imgLoading: true, imgResult: '' });

        wx.request({
            url: 'http://127.0.0.1:3000/works/image',
            method: 'POST',
            data: {
                user_id: this.data.user.id,
                prompt: this.data.imgPrompt,
                negative_prompt: this.data.imgNegative
            },
            success: (res) => {
                if (res.data.success) {
                    this.setData({
                        imgResult: res.data.data.image_url,
                        imgWorkId: res.data.data.id
                    });
                } else {
                    wx.showToast({ title: res.data.message, icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '服务连接失败', icon: 'none' });
            },
            complete: () => {
                this.setData({ imgLoading: false });
            }
        });
    },

    // 保存图片到相册
    saveImage() {
        if (!this.data.imgResult) return;
        wx.downloadFile({
            url: 'http://127.0.0.1:3000' + this.data.imgResult,
            success: (res) => {
                wx.saveImageToPhotosAlbum({
                    filePath: res.tempFilePath,
                    success: () => {
                        wx.showToast({ title: '已保存到相册', icon: 'success' });
                    },
                    fail: () => {
                        wx.showToast({ title: '保存失败，请检查相册权限', icon: 'none' });
                    }
                });
            }
        });
    },

    // 收藏图片
    favImage() {
        wx.request({
            url: 'http://127.0.0.1:3000/favorites',
            method: 'POST',
            data: {
                user_id: this.data.user.id,
                work_type: 'image',
                work_id: this.data.imgWorkId
            },
            success: (res) => {
                if (res.data.success) {
                    wx.showToast({ title: '已收藏', icon: 'success' });
                } else {
                    wx.showToast({ title: res.data.message, icon: 'none' });
                }
            }
        });
    }
});
```

- [ ] **Step 2: 编写创作页 WXML**

```xml
<!-- exam/pages/create/create.wxml -->
<view class="page">
    <!-- Tab 切换 -->
    <view class="tab-bar">
        <view class="tab-item {{tabIndex === index ? 'active' : ''}}"
              wx:for="{{tabs}}" wx:key="index"
              data-index="{{index}}"
              bindtap="switchTab">
            {{item}}
        </view>
    </view>

    <!-- 文案生成面板 -->
    <view class="panel" wx:if="{{tabIndex === 0}}">
        <!-- 类型选择 -->
        <view class="style-row">
            <text class="label">文案类型：</text>
            <view class="style-tags">
                <view class="tag {{styleIndex === index ? 'tag-active' : ''}}"
                      wx:for="{{styles}}" wx:key="index"
                      data-index="{{index}}"
                      bindtap="selectStyle">
                    {{item}}
                </view>
            </view>
        </view>

        <!-- 关键词输入 -->
        <view class="input-area">
            <text class="label">主题/关键词：</text>
            <textarea placeholder="输入你想写的主题或关键词..."
                      value="{{copyPrompt}}"
                      bindinput="onCopyInput"
                      class="textarea" />
        </view>

        <!-- 生成按钮 -->
        <button class="gen-btn" bindtap="generateCopy"
                loading="{{copyLoading}}" disabled="{{copyLoading}}">
            {{copyLoading ? '生成中...' : '✨ 生成文案'}}
        </button>

        <!-- 生成结果 -->
        <view class="result" wx:if="{{copyResult}}">
            <text class="result-title">生成结果</text>
            <view class="result-content">
                <text class="result-text">{{copyResult}}</text>
            </view>
            <view class="result-actions">
                <button class="action-btn" bindtap="copyText">📋 复制</button>
                <button class="action-btn" bindtap="saveCopy">💾 保存</button>
                <button class="action-btn" bindtap="favCopy">⭐ 收藏</button>
            </view>
        </view>
    </view>

    <!-- 图片生成面板 -->
    <view class="panel" wx:if="{{tabIndex === 1}}">
        <view class="input-area">
            <text class="label">图片描述词：</text>
            <textarea placeholder="用文字描述你想生成的画面..."
                      value="{{imgPrompt}}"
                      bindinput="onImgPromptInput"
                      class="textarea" />
        </view>

        <view class="input-area">
            <text class="label">负面描述词（可选）：</text>
            <textarea placeholder="不想出现的内容..."
                      value="{{imgNegative}}"
                      bindinput="onImgNegativeInput"
                      class="textarea small" />
        </view>

        <button class="gen-btn" bindtap="generateImage"
                loading="{{imgLoading}}" disabled="{{imgLoading}}">
            {{imgLoading ? '生成中...' : '🎨 生成图片'}}
        </button>

        <view class="result" wx:if="{{imgResult}}">
            <image src="http://127.0.0.1:3000{{imgResult}}" mode="widthFix" class="result-img" />
            <view class="result-actions">
                <button class="action-btn" bindtap="saveImage">📥 保存到相册</button>
                <button class="action-btn" bindtap="favImage">⭐ 收藏</button>
            </view>
        </view>
    </view>
</view>
```

- [ ] **Step 3: 编写创作页 WXSS**

```css
/* exam/pages/create/create.wxss */
.page {
    padding: 20rpx;
    background: #f5f5f5;
    min-height: 100vh;
}

.tab-bar {
    display: flex;
    background: #fff;
    border-radius: 16rpx;
    overflow: hidden;
    margin-bottom: 30rpx;
}
.tab-item {
    flex: 1;
    text-align: center;
    padding: 24rpx;
    font-size: 28rpx;
    color: #666;
}
.tab-item.active {
    background: #667eea;
    color: #fff;
}

.panel {
    background: #fff;
    border-radius: 20rpx;
    padding: 30rpx;
}

.label {
    font-size: 28rpx;
    font-weight: bold;
    color: #333;
    display: block;
    margin-bottom: 12rpx;
}

.style-row {
    margin-bottom: 30rpx;
}
.style-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
}
.tag {
    padding: 12rpx 28rpx;
    border: 2rpx solid #ddd;
    border-radius: 30rpx;
    font-size: 26rpx;
    color: #666;
}
.tag-active {
    border-color: #667eea;
    color: #667eea;
    background: #f0f0ff;
}

.input-area {
    margin-bottom: 30rpx;
}
.textarea {
    width: 100%;
    min-height: 150rpx;
    border: 2rpx solid #eee;
    border-radius: 12rpx;
    padding: 16rpx;
    font-size: 28rpx;
    box-sizing: border-box;
}
.textarea.small {
    min-height: 100rpx;
}

.gen-btn {
    width: 100%;
    background: #667eea;
    color: #fff;
    border-radius: 12rpx;
    font-size: 30rpx;
    padding: 20rpx 0;
    margin-bottom: 30rpx;
    border: none;
}

.result {
    border-top: 2rpx solid #f0f0f0;
    padding-top: 24rpx;
}
.result-title {
    font-size: 28rpx;
    font-weight: bold;
    color: #333;
    display: block;
    margin-bottom: 16rpx;
}
.result-content {
    background: #f9f9f9;
    border-radius: 12rpx;
    padding: 20rpx;
    margin-bottom: 20rpx;
}
.result-text {
    font-size: 30rpx;
    color: #333;
    line-height: 1.8;
    white-space: pre-wrap;
}
.result-img {
    width: 100%;
    border-radius: 12rpx;
    margin-bottom: 20rpx;
}
.result-actions {
    display: flex;
    gap: 16rpx;
}
.action-btn {
    flex: 1;
    font-size: 24rpx;
    padding: 16rpx 0;
    background: #f0f0f0;
    border-radius: 10rpx;
    border: none;
    text-align: center;
}
```

- [ ] **Step 4: 编写创作页 JSON**

```json
{
    "navigationBarTitleText": "AI 创作"
}
```

- [ ] **Step 5: 提交**

```bash
git add exam/pages/create/
git commit -m "feat: 添加创作页 — 文案生成 + 图片生成"
```

---

## Phase 7: 小程序前端 — AI 聊天页

### Task 11: AI 聊天页

**文件:**
- Create: `exam/pages/chat/chat.js`
- Create: `exam/pages/chat/chat.wxml`
- Create: `exam/pages/chat/chat.wxss`
- Create: `exam/pages/chat/chat.json`

- [ ] **Step 1: 编写聊天页 JS**

```js
// exam/pages/chat/chat.js
Page({
    data: {
        messages: [],
        inputText: '',
        conversationId: '',
        user: null,
        loading: false
    },

    onLoad() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.navigateBack();
            return;
        }
        this.setData({
            user,
            conversationId: 'conv_' + Date.now()
        });
    },

    onInput(e) {
        this.setData({ inputText: e.detail.value });
    },

    sendMessage() {
        const text = this.data.inputText.trim();
        if (!text || this.data.loading) return;

        // 添加用户消息到列表
        const userMsg = { role: 'user', content: text };
        const messages = [...this.data.messages, userMsg];
        this.setData({
            messages,
            inputText: '',
            loading: true
        });

        // 构建发送给 AI 的消息历史（最近10轮）
        const aiMessages = messages.slice(-10).map(m => ({
            role: m.role,
            content: m.content
        }));

        wx.request({
            url: 'http://127.0.0.1:3000/ai/chat',
            method: 'POST',
            data: {
                messages: aiMessages,
                conversation_id: this.data.conversationId,
                user_id: this.data.user.id
            },
            success: (res) => {
                if (res.data.success) {
                    const aiMsg = { role: 'assistant', content: res.data.data.reply };
                    this.setData({
                        messages: [...this.data.messages, aiMsg],
                        conversationId: res.data.data.conversation_id
                    });
                } else {
                    wx.showToast({ title: res.data.message, icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '发送失败', icon: 'none' });
            },
            complete: () => {
                this.setData({ loading: false });
                this.scrollToBottom();
            }
        });
    },

    scrollToBottom() {
        wx.createSelectorQuery()
            .select('#msgList')
            .node()
            .exec((res) => {
                if (res[0]) {
                    res[0].node.scrollTop = 99999;
                }
            });
    },

    // 新对话
    newChat() {
        this.setData({
            messages: [],
            conversationId: 'conv_' + Date.now()
        });
        wx.showToast({ title: '新对话', icon: 'success' });
    }
});
```

- [ ] **Step 2: 编写聊天页 WXML**

```xml
<!-- exam/pages/chat/chat.wxml -->
<view class="page">
    <!-- 顶部栏 -->
    <view class="chat-header">
        <text class="chat-title">AI 聊天</text>
        <text class="new-chat" bindtap="newChat">+ 新对话</text>
    </view>

    <!-- 消息列表 -->
    <scroll-view class="msg-list" scroll-y id="msgList" scroll-into-view="msg-{{messages.length - 1}}">
        <view class="msg-empty" wx:if="{{messages.length === 0}}">
            <text class="empty-icon">💬</text>
            <text class="empty-text">开始和 AI 对话吧</text>
        </view>
        <view class="msg-item {{item.role}}" wx:for="{{messages}}" wx:key="index" id="msg-{{index}}">
            <view class="msg-bubble {{item.role}}">
                <text>{{item.content}}</text>
            </view>
        </view>
        <view class="msg-item assistant" wx:if="{{loading}}">
            <view class="msg-bubble assistant typing">
                <text>思考中...</text>
            </view>
        </view>
    </scroll-view>

    <!-- 输入区 -->
    <view class="input-bar">
        <input type="text" placeholder="输入消息..."
               value="{{inputText}}"
               bindinput="onInput"
               confirm-type="send"
               bindconfirm="sendMessage"
               class="chat-input" />
        <button class="send-btn" bindtap="sendMessage" disabled="{{loading}}">发送</button>
    </view>
</view>
```

- [ ] **Step 3: 编写聊天页 WXSS**

```css
/* exam/pages/chat/chat.wxss */
.page {
    display: flex;
    flex-direction: column;
    height: 100vh;
    background: #f0f0f0;
}

.chat-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20rpx 30rpx;
    background: #fff;
    border-bottom: 1rpx solid #e5e5e5;
}
.chat-title {
    font-size: 32rpx;
    font-weight: bold;
}
.new-chat {
    font-size: 26rpx;
    color: #667eea;
}

.msg-list {
    flex: 1;
    padding: 20rpx;
}

.msg-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-top: 200rpx;
}
.empty-icon {
    font-size: 80rpx;
    margin-bottom: 20rpx;
}
.empty-text {
    font-size: 28rpx;
    color: #999;
}

.msg-item {
    margin-bottom: 24rpx;
    display: flex;
}
.msg-item.user {
    justify-content: flex-end;
}
.msg-item.assistant {
    justify-content: flex-start;
}

.msg-bubble {
    max-width: 80%;
    padding: 20rpx 24rpx;
    border-radius: 16rpx;
    font-size: 28rpx;
    line-height: 1.6;
    word-break: break-all;
}
.msg-bubble.user {
    background: #667eea;
    color: #fff;
    border-bottom-right-radius: 4rpx;
}
.msg-bubble.assistant {
    background: #fff;
    color: #333;
    border-bottom-left-radius: 4rpx;
}
.msg-bubble.typing {
    opacity: 0.6;
}

.input-bar {
    display: flex;
    align-items: center;
    padding: 16rpx 20rpx;
    background: #fff;
    border-top: 1rpx solid #e5e5e5;
    padding-bottom: env(safe-area-inset-bottom);
}
.chat-input {
    flex: 1;
    height: 72rpx;
    background: #f5f5f5;
    border-radius: 36rpx;
    padding: 0 30rpx;
    font-size: 28rpx;
}
.send-btn {
    margin-left: 16rpx;
    width: 120rpx;
    height: 72rpx;
    line-height: 72rpx;
    background: #667eea;
    color: #fff;
    border-radius: 36rpx;
    font-size: 26rpx;
    text-align: center;
    padding: 0;
    border: none;
}
```

- [ ] **Step 4: 编写聊天页 JSON**

```json
{
    "navigationBarTitleText": "AI 聊天"
}
```

- [ ] **Step 5: 提交**

```bash
git add exam/pages/chat/
git commit -m "feat: 添加 AI 聊天页"
```

---

## Phase 8: 小程序前端 — 作品列表页 + 收藏页 + 对话历史页

### Task 12: 作品列表页

**文件:**
- Create: `exam/pages/works/works.js`
- Create: `exam/pages/works/works.wxml`
- Create: `exam/pages/works/works.wxss`
- Create: `exam/pages/works/works.json`

- [ ] **Step 1: 编写作品列表页 JS**

```js
// exam/pages/works/works.js
Page({
    data: {
        tabIndex: 0,
        tabs: ['文案作品', '图片作品'],
        copyList: [],
        imageList: [],
        user: null
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.navigateBack();
            return;
        }
        this.setData({ user });
        this.loadCopies();
        this.loadImages();
    },

    switchTab(e) {
        this.setData({ tabIndex: parseInt(e.currentTarget.dataset.index) });
    },

    loadCopies() {
        wx.request({
            url: `http://127.0.0.1:3000/works/copy?user_id=${this.data.user.id}&page=1&size=50`,
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    this.setData({ copyList: res.data.data.list });
                }
            }
        });
    },

    loadImages() {
        wx.request({
            url: `http://127.0.0.1:3000/works/image?user_id=${this.data.user.id}&page=1&size=50`,
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    this.setData({ imageList: res.data.data.list });
                }
            }
        });
    },

    // 查看文案详情
    viewCopy(e) {
        const item = e.currentTarget.dataset.item;
        wx.showModal({
            title: item.style || '文案',
            content: item.content,
            showCancel: false,
            confirmText: '关闭'
        });
    },

    // 删除文案
    deleteCopy(e) {
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: '确认删除',
            content: '删除后不可恢复',
            success: (res) => {
                if (res.confirm) {
                    wx.request({
                        url: `http://127.0.0.1:3000/works/copy/${id}`,
                        method: 'DELETE',
                        success: () => {
                            wx.showToast({ title: '已删除', icon: 'success' });
                            this.loadCopies();
                        }
                    });
                }
            }
        });
    },

    // 删除图片
    deleteImage(e) {
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: '确认删除',
            content: '删除后不可恢复',
            success: (res) => {
                if (res.confirm) {
                    wx.request({
                        url: `http://127.0.0.1:3000/works/image/${id}`,
                        method: 'DELETE',
                        success: () => {
                            wx.showToast({ title: '已删除', icon: 'success' });
                            this.loadImages();
                        }
                    });
                }
            }
        });
    }
});
```

- [ ] **Step 2: 编写作品列表页 WXML**

```xml
<!-- exam/pages/works/works.wxml -->
<view class="page">
    <view class="tab-bar">
        <view class="tab-item {{tabIndex === index ? 'active' : ''}}"
              wx:for="{{tabs}}" wx:key="index"
              data-index="{{index}}" bindtap="switchTab">
            {{item}}
        </view>
    </view>

    <!-- 文案列表 -->
    <view class="list" wx:if="{{tabIndex === 0}}">
        <view class="empty" wx:if="{{copyList.length === 0}}">
            <text>暂无文案作品</text>
        </view>
        <view class="card" wx:for="{{copyList}}" wx:key="id" data-item="{{item}}" bindtap="viewCopy">
            <view class="card-header">
                <text class="card-type">{{item.style}}</text>
                <text class="card-time">{{item.created_at}}</text>
            </view>
            <text class="card-text">{{item.preview || item.content}}</text>
            <view class="card-actions">
                <text class="del-btn" data-id="{{item.id}}" catchtap="deleteCopy">删除</text>
            </view>
        </view>
    </view>

    <!-- 图片列表 -->
    <view class="list" wx:if="{{tabIndex === 1}}">
        <view class="empty" wx:if="{{imageList.length === 0}}">
            <text>暂无图片作品</text>
        </view>
        <view class="card" wx:for="{{imageList}}" wx:key="id">
            <image src="http://127.0.0.1:3000{{item.image_url}}" mode="widthFix" class="card-img" />
            <text class="card-prompt">{{item.prompt}}</text>
            <view class="card-actions">
                <text class="del-btn" data-id="{{item.id}}" bindtap="deleteImage">删除</text>
            </view>
        </view>
    </view>
</view>
```

- [ ] **Step 3: 编写作品列表页 WXSS**

```css
/* exam/pages/works/works.wxss */
.page { padding: 20rpx; background: #f5f5f5; min-height: 100vh; }
.tab-bar { display: flex; background: #fff; border-radius: 16rpx; overflow: hidden; margin-bottom: 20rpx; }
.tab-item { flex: 1; text-align: center; padding: 20rpx; font-size: 28rpx; color: #666; }
.tab-item.active { background: #667eea; color: #fff; }
.list { }
.empty { text-align: center; padding: 100rpx 0; color: #999; font-size: 28rpx; }
.card { background: #fff; border-radius: 16rpx; padding: 24rpx; margin-bottom: 20rpx; }
.card-header { display: flex; justify-content: space-between; margin-bottom: 12rpx; }
.card-type { font-size: 24rpx; color: #667eea; }
.card-time { font-size: 22rpx; color: #999; }
.card-text { font-size: 28rpx; color: #333; line-height: 1.6; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
.card-img { width: 100%; border-radius: 12rpx; }
.card-prompt { font-size: 26rpx; color: #666; margin-top: 12rpx; display: block; }
.card-actions { display: flex; justify-content: flex-end; margin-top: 16rpx; }
.del-btn { font-size: 24rpx; color: #ff4444; padding: 8rpx 20rpx; }
```

- [ ] **Step 4: 编写作品列表页 JSON**

```json
{
    "navigationBarTitleText": "我的作品"
}
```

- [ ] **Step 5: 提交**

```bash
git add exam/pages/works/
git commit -m "feat: 添加作品列表页"
```

---

### Task 13: 收藏页

**文件:**
- Create: `exam/pages/favorites/favorites.js`
- Create: `exam/pages/favorites/favorites.wxml`
- Create: `exam/pages/favorites/favorites.wxss`
- Create: `exam/pages/favorites/favorites.json`

- [ ] **Step 1: 编写收藏页 JS**

```js
// exam/pages/favorites/favorites.js
Page({
    data: {
        tabIndex: 0,
        tabs: ['收藏的文案', '收藏的图片'],
        copyFavs: [],
        imageFavs: [],
        user: null
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.navigateBack();
            return;
        }
        this.setData({ user });
        this.loadFavorites('copy');
        this.loadFavorites('image');
    },

    switchTab(e) {
        this.setData({ tabIndex: parseInt(e.currentTarget.dataset.index) });
    },

    loadFavorites(type) {
        wx.request({
            url: `http://127.0.0.1:3000/favorites?user_id=${this.data.user.id}&type=${type}`,
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    if (type === 'copy') {
                        this.setData({ copyFavs: res.data.data });
                    } else {
                        this.setData({ imageFavs: res.data.data });
                    }
                }
            }
        });
    },

    // 取消收藏
    removeFav(e) {
        const favId = e.currentTarget.dataset.id;
        const type = e.currentTarget.dataset.type;
        wx.showModal({
            title: '取消收藏',
            content: '确定取消收藏？',
            success: (res) => {
                if (res.confirm) {
                    wx.request({
                        url: `http://127.0.0.1:3000/favorites/${favId}`,
                        method: 'DELETE',
                        success: () => {
                            wx.showToast({ title: '已取消', icon: 'success' });
                            this.loadFavorites(type);
                        }
                    });
                }
            }
        });
    }
});
```

- [ ] **Step 2: 编写收藏页 WXML**

```xml
<!-- exam/pages/favorites/favorites.wxml -->
<view class="page">
    <view class="tab-bar">
        <view class="tab-item {{tabIndex === index ? 'active' : ''}}"
              wx:for="{{tabs}}" wx:key="index"
              data-index="{{index}}" bindtap="switchTab">
            {{item}}
        </view>
    </view>

    <!-- 收藏的文案 -->
    <view class="list" wx:if="{{tabIndex === 0}}">
        <view class="empty" wx:if="{{copyFavs.length === 0}}">
            <text>暂无收藏的文案</text>
        </view>
        <view class="card" wx:for="{{copyFavs}}" wx:key="favorite_id">
            <view class="card-header">
                <text class="card-type">{{item.style}}</text>
                <text class="card-time">{{item.created_at}}</text>
            </view>
            <text class="card-text">{{item.preview || item.content}}</text>
            <view class="card-actions">
                <text class="unfav-btn" data-id="{{item.favorite_id}}" data-type="copy" bindtap="removeFav">取消收藏</text>
            </view>
        </view>
    </view>

    <!-- 收藏的图片 -->
    <view class="list" wx:if="{{tabIndex === 1}}">
        <view class="empty" wx:if="{{imageFavs.length === 0}}">
            <text>暂无收藏的图片</text>
        </view>
        <view class="card" wx:for="{{imageFavs}}" wx:key="favorite_id">
            <image src="http://127.0.0.1:3000{{item.image_url}}" mode="widthFix" class="card-img" />
            <text class="card-prompt">{{item.prompt}}</text>
            <view class="card-actions">
                <text class="unfav-btn" data-id="{{item.favorite_id}}" data-type="image" bindtap="removeFav">取消收藏</text>
            </view>
        </view>
    </view>
</view>
```

- [ ] **Step 3: 编写收藏页 WXSS + JSON**

收藏页样式与作品列表页相同，直接复用：
```css
/* exam/pages/favorites/favorites.wxss — 复用 works.wxss */
.page { padding: 20rpx; background: #f5f5f5; min-height: 100vh; }
.tab-bar { display: flex; background: #fff; border-radius: 16rpx; overflow: hidden; margin-bottom: 20rpx; }
.tab-item { flex: 1; text-align: center; padding: 20rpx; font-size: 28rpx; color: #666; }
.tab-item.active { background: #667eea; color: #fff; }
.list { }
.empty { text-align: center; padding: 100rpx 0; color: #999; font-size: 28rpx; }
.card { background: #fff; border-radius: 16rpx; padding: 24rpx; margin-bottom: 20rpx; }
.card-header { display: flex; justify-content: space-between; margin-bottom: 12rpx; }
.card-type { font-size: 24rpx; color: #667eea; }
.card-time { font-size: 22rpx; color: #999; }
.card-text { font-size: 28rpx; color: #333; line-height: 1.6; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
.card-img { width: 100%; border-radius: 12rpx; }
.card-prompt { font-size: 26rpx; color: #666; margin-top: 12rpx; display: block; }
.card-actions { display: flex; justify-content: flex-end; margin-top: 16rpx; }
.unfav-btn { font-size: 24rpx; color: #999; padding: 8rpx 20rpx; }
```

```json
{
    "navigationBarTitleText": "我的收藏"
}
```

- [ ] **Step 4: 提交**

```bash
git add exam/pages/favorites/
git commit -m "feat: 添加收藏页"
```

---

### Task 14: 对话历史页

**文件:**
- Create: `exam/pages/chat-history/chat-history.js`
- Create: `exam/pages/chat-history/chat-history.wxml`
- Create: `exam/pages/chat-history/chat-history.wxss`
- Create: `exam/pages/chat-history/chat-history.json`

- [ ] **Step 1: 编写对话历史页 JS**

```js
// exam/pages/chat-history/chat-history.js
Page({
    data: {
        conversations: [],
        user: null
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.navigateBack();
            return;
        }
        this.setData({ user });
        this.loadList();
    },

    loadList() {
        wx.request({
            url: `http://127.0.0.1:3000/conversations?user_id=${this.data.user.id}`,
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    this.setData({ conversations: res.data.data });
                }
            }
        });
    },

    // 查看对话详情
    viewChat(e) {
        const convId = e.currentTarget.dataset.id;
        wx.request({
            url: `http://127.0.0.1:3000/conversations/${convId}?user_id=${this.data.user.id}`,
            method: 'GET',
            success: (res) => {
                if (res.data.success && res.data.data.length > 0) {
                    const msgs = res.data.data;
                    let content = '';
                    msgs.forEach(m => {
                        content += `[${m.role === 'user' ? '你' : 'AI'}] ${m.content}\n\n`;
                    });
                    wx.showModal({
                        title: '对话详情',
                        content: content.substring(0, 1500),
                        showCancel: false,
                        confirmText: '关闭'
                    });
                }
            }
        });
    }
});
```

- [ ] **Step 2: 编写对话历史页 WXML**

```xml
<!-- exam/pages/chat-history/chat-history.wxml -->
<view class="page">
    <view class="empty" wx:if="{{conversations.length === 0}}">
        <text>暂无对话记录</text>
    </view>
    <view class="conv-item" wx:for="{{conversations}}" wx:key="conversation_id"
          data-id="{{item.conversation_id}}" bindtap="viewChat">
        <view class="conv-left">
            <text class="conv-title">{{item.title || '新对话'}}</text>
            <text class="conv-meta">{{item.msg_count}} 条消息</text>
        </view>
        <view class="conv-right">
            <text class="conv-time">{{item.last_time}}</text>
        </view>
    </view>
</view>
```

- [ ] **Step 3: 编写对话历史页 WXSS + JSON**

```css
/* exam/pages/chat-history/chat-history.wxss */
.page { padding: 20rpx; background: #f5f5f5; min-height: 100vh; }
.empty { text-align: center; padding: 100rpx 0; color: #999; font-size: 28rpx; }
.conv-item { display: flex; justify-content: space-between; align-items: center; background: #fff; border-radius: 16rpx; padding: 24rpx; margin-bottom: 16rpx; }
.conv-left { display: flex; flex-direction: column; }
.conv-title { font-size: 28rpx; color: #333; margin-bottom: 8rpx; }
.conv-meta { font-size: 24rpx; color: #999; }
.conv-right { }
.conv-time { font-size: 22rpx; color: #ccc; }
```

```json
{
    "navigationBarTitleText": "对话历史"
}
```

- [ ] **Step 4: 提交**

```bash
git add exam/pages/chat-history/
git commit -m "feat: 添加对话历史页"
```

---

## Phase 9: 小程序前端 — 我的页改造 + app.json 更新

### Task 15: 我的页改造

**文件:**
- Modify: `exam/pages/my/my.js`
- Modify: `exam/pages/my/my.wxml`
- Modify: `exam/pages/my/my.wxss`

- [ ] **Step 1: 编写我的页 JS**

```js
// exam/pages/my/my.js
Page({
    data: {
        user: null,
        stats: {
            copy_count: 0,
            image_count: 0,
            chat_count: 0,
            fav_count: 0
        }
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.switchTab({ url: '/pages/index/index' });
            return;
        }
        this.setData({ user });
        this.loadStats();
    },

    loadStats() {
        wx.request({
            url: `http://127.0.0.1:3000/stats?user_id=${this.data.user.id}`,
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    this.setData({ stats: res.data.data });
                }
            }
        });
    },

    // 导航
    goToWorks() {
        wx.navigateTo({ url: '/pages/works/works' });
    },
    goToFavorites() {
        wx.navigateTo({ url: '/pages/favorites/favorites' });
    },
    goToChatHistory() {
        wx.navigateTo({ url: '/pages/chat-history/chat-history' });
    },

    // 退出登录
    logout() {
        wx.showModal({
            title: '确认退出',
            content: '退出后需重新登录',
            success: (res) => {
                if (res.confirm) {
                    wx.removeStorageSync('user');
                    wx.switchTab({ url: '/pages/index/index' });
                }
            }
        });
    }
});
```

- [ ] **Step 2: 编写我的页 WXML**

```xml
<!-- exam/pages/my/my.wxml -->
<scroll-view class="page" scroll-y>
    <!-- 用户信息 -->
    <view class="user-card">
        <view class="avatar">👤</view>
        <text class="username">{{user.username}}</text>
    </view>

    <!-- 使用统计 -->
    <view class="stats-row">
        <view class="stat-item">
            <text class="stat-num">{{stats.copy_count}}</text>
            <text class="stat-label">文案</text>
        </view>
        <view class="stat-item">
            <text class="stat-num">{{stats.image_count}}</text>
            <text class="stat-label">图片</text>
        </view>
        <view class="stat-item">
            <text class="stat-num">{{stats.chat_count}}</text>
            <text class="stat-label">对话</text>
        </view>
        <view class="stat-item">
            <text class="stat-num">{{stats.fav_count}}</text>
            <text class="stat-label">收藏</text>
        </view>
    </view>

    <!-- 功能入口 -->
    <view class="menu-list">
        <view class="menu-item" bindtap="goToWorks">
            <text>📂 我的作品</text>
            <text class="arrow">›</text>
        </view>
        <view class="menu-item" bindtap="goToFavorites">
            <text>⭐ 我的收藏</text>
            <text class="arrow">›</text>
        </view>
        <view class="menu-item" bindtap="goToChatHistory">
            <text>💬 对话历史</text>
            <text class="arrow">›</text>
        </view>
    </view>

    <!-- 退出 -->
    <button class="logout-btn" bindtap="logout">退出登录</button>
</scroll-view>
```

- [ ] **Step 3: 编写我的页 WXSS**

```css
/* exam/pages/my/my.wxss */
.page {
    padding: 20rpx;
    background: #f5f5f5;
    min-height: 100vh;
}

.user-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 20rpx;
    padding: 40rpx;
    margin-bottom: 30rpx;
    color: #fff;
}
.avatar {
    font-size: 80rpx;
    margin-bottom: 16rpx;
}
.username {
    font-size: 32rpx;
    font-weight: bold;
}

.stats-row {
    display: flex;
    background: #fff;
    border-radius: 16rpx;
    padding: 30rpx 20rpx;
    margin-bottom: 30rpx;
}
.stat-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
}
.stat-num {
    font-size: 40rpx;
    font-weight: bold;
    color: #667eea;
}
.stat-label {
    font-size: 24rpx;
    color: #999;
    margin-top: 8rpx;
}

.menu-list {
    background: #fff;
    border-radius: 16rpx;
    margin-bottom: 30rpx;
}
.menu-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx;
    font-size: 28rpx;
    border-bottom: 1rpx solid #f5f5f5;
}
.menu-item:last-child {
    border-bottom: none;
}
.arrow {
    font-size: 36rpx;
    color: #ccc;
}

.logout-btn {
    width: 100%;
    background: #fff;
    color: #ff4444;
    border-radius: 16rpx;
    font-size: 28rpx;
    padding: 24rpx 0;
    margin-top: 40rpx;
    border: none;
}
```

- [ ] **Step 4: 提交**

```bash
git add exam/pages/my/
git commit -m "feat: 我的页改造 — 用户信息/统计/入口/退出"
```

---

### Task 16: 更新 app.json 添加新页面和 Tab

**文件:**
- Modify: `exam/app.json`

- [ ] **Step 1: 更新 app.json**

将 `exam/app.json` 改为：

```json
{
    "pages": [
        "pages/index/index",
        "pages/register/register",
        "pages/home/home",
        "pages/create/create",
        "pages/my/my",
        "pages/chat/chat",
        "pages/works/works",
        "pages/favorites/favorites",
        "pages/chat-history/chat-history"
    ],
    "tabBar": {
        "color": "#000000",
        "selectedColor": "#667eea",
        "list": [
            {
                "pagePath": "pages/home/home",
                "text": "首页"
            },
            {
                "pagePath": "pages/create/create",
                "text": "创作"
            },
            {
                "pagePath": "pages/my/my",
                "text": "我的"
            }
        ]
    },
    "window": {
        "navigationBarTextStyle": "black",
        "navigationBarTitleText": "AI 创作",
        "navigationBarBackgroundColor": "#ffffff"
    },
    "style": "v2",
    "componentFramework": "glass-easel",
    "sitemapLocation": "sitemap.json",
    "lazyCodeLoading": "requiredComponents"
}
```

- [ ] **Step 2: 提交**

```bash
git add exam/app.json
git commit -m "feat: 更新 app.json — 添加创作 Tab 和新页面路由"
```

---

## Phase 10: 最终测试与验证

### Task 17: 启动服务并验证

- [ ] **Step 1: 启动后端服务**

```bash
cd server && node server.js
```

预期输出：
```
服务器启动成功
http://localhost:3000
DeepSeek AI ready
```

- [ ] **Step 2: 测试所有 API 接口**

```bash
# 测试每日推荐
curl http://localhost:3000/ai/daily

# 测试文案生成
curl -X POST http://localhost:3000/ai/copy \
  -H "Content-Type: application/json" \
  -d '{"style":"朋友圈文案","prompt":"今天天气真好"}'

# 测试统计
curl "http://localhost:3000/stats?user_id=1"
```

- [ ] **Step 3: 在微信开发者工具中打开小程序**

- [ ] **Step 4: 逐页验证**

1. 登录页 → 输入账号密码 → 登录成功跳转首页
2. 首页 → 查看每日推荐 → 点击快捷入口
3. 创作页 → 生成文案（选择类型 → 输入关键词 → 生成 → 复制/保存/收藏）
4. 创作页 → 生成图片（输入描述词 → 生成 → 保存/收藏）
5. AI 聊天页 → 发送消息 → 多轮对话 → 新对话
6. 作品列表页 → 查看/删除
7. 收藏页 → 查看/取消收藏
8. 对话历史页 → 查看列表 → 查看详情
9. 我的页 → 查看统计 → 退出登录

- [ ] **Step 5: 提交最终修改**

```bash
git add -A
git commit -m "完成 AI 创作小程序期末作业"
```

---

## 实施顺序总结

```
Phase 1  → Task 1:  建表
Phase 2  → Task 2:  DeepSeek 封装
Phase 3  → Task 3-6: 服务端 API (ai/works/favorites/conversations+stats)
Phase 3  → Task 7:  注册路由 + 更新登录
Phase 4  → Task 8:  登录页存储用户
Phase 5  → Task 9:  首页改造
Phase 6  → Task 10: 创作页
Phase 7  → Task 11: AI 聊天页
Phase 8  → Task 12-14: 作品列表/收藏/对话历史
Phase 9  → Task 15-16: 我的页 + app.json
Phase 10 → Task 17: 测试验证
```
