// server/works.js
const express = require("express");
const router = express.Router();
const db = require("./db");
const crypto = require("crypto");
const { chat, enhancePrompt, generateNegativePrompt, enhancePromptChinese } = require("./deepseek");
const { generateImage: cloudGenerate, listImageModels, getRecommendedModel } = require("./siliconflow");
const { getPromptLibrary, searchPrompts } = require("./prompts");
const fs = require("fs");
const path = require("path");
const https = require("https");
const http = require("http");

const SD_API = "http://127.0.0.1:7860";
const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY || "";

// 风格预设：不同风格的 SD 参数优化
const STYLE_PRESETS = {
    general: {
        label: "通用",
        sampler: "Euler a",
        steps: 20,
        cfg_scale: 7,
        quality_tags: "masterpiece, best quality, high resolution, highly detailed",
        style_guide: "",
        default_negative: "low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature"
    },
    photorealistic: {
        label: "写实摄影",
        sampler: "DPM++ 2M Karras",
        steps: 25,
        cfg_scale: 7,
        quality_tags: "photorealistic, 8k, highly detailed, sharp focus, professional photography, natural lighting",
        style_guide: "写实摄影风格，真实光影，清晰对焦，自然色彩",
        default_negative: "low quality, blurry, cartoon, painting, 3d render, anime, illustration, watermark, text, distorted"
    },
    anime: {
        label: "动漫风",
        sampler: "Euler a",
        steps: 20,
        cfg_scale: 9,
        quality_tags: "anime style, illustration, vibrant colors, clean linework, high quality",
        style_guide: "日系动漫插画风格，鲜艳色彩，干净线条",
        default_negative: "low quality, blurry, photorealistic, 3d, realistic, ugly, watermark, text, signature"
    },
    ink: {
        label: "水墨画",
        sampler: "Euler a",
        steps: 20,
        cfg_scale: 7,
        quality_tags: "traditional Chinese ink wash painting, elegant brushwork, misty atmosphere, artistic",
        style_guide: "中国传统水墨画风格，写意笔触，留白意境，墨色晕染",
        default_negative: "low quality, blurry, photorealistic, 3d render, oil painting, western style, watermark, text"
    },
    cyberpunk: {
        label: "赛博朋克",
        sampler: "DPM++ 2M Karras",
        steps: 25,
        cfg_scale: 8,
        quality_tags: "cyberpunk, neon lights, futuristic city, high contrast, rain-slicked, cinematic lighting",
        style_guide: "赛博朋克风格，霓虹灯光，未来都市，高对比度，电影感",
        default_negative: "low quality, blurry, natural scenery, rural, vintage, medieval, daylight, bright, watermark"
    }
};

/**
 * 检测文本是否包含中文
 */
function hasChinese(text) {
    return /[一-鿿]/.test(text);
}

/**
 * 将中文 prompt 翻译为英文（用于 SD 图片生成）
 */
async function translateToEnglish(chineseText) {
    const messages = [
        {
            role: "system",
            content: "你是一个专业翻译。将用户输入的中文翻译成英文，只输出翻译结果，不要任何解释。翻译时要保留艺术风格词汇（如赛博朋克、水墨风等），并转换为 Stable Diffusion 能理解的英文标签。"
        },
        {
            role: "user",
            content: chineseText
        }
    ];
    const result = await chat(messages, { temperature: 0.3, max_tokens: 200 });
    return result.trim();
}

// ==================== 文案作品 ====================

/**
 * POST /works/copy
 * 保存文案作品
 * Body: { user_id, style, prompt, content }
 */
router.post("/copy", async (req, res) => {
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
router.get("/copy", async (req, res) => {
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
router.delete("/copy/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { user_id } = req.query;
        if (!user_id) {
            return res.status(400).json({ success: false, message: "user_id 不能为空" });
        }
        // 验证所有权
        const [copyRows] = await db.query("SELECT id FROM copyworks WHERE id = ? AND user_id = ?", [id, user_id]);
        if (copyRows.length === 0) {
            return res.status(404).json({ success: false, message: "作品不存在或无权删除" });
        }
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
 * 生成图片并保存（支持风格预设、AI增强、多图生成）
 * Body: { user_id, prompt, negative_prompt?, style?, enhance?, count? }
 */
router.post("/image", async (req, res) => {
    try {
        const {
            user_id,
            prompt,
            negative_prompt = "",
            style = "general",
            enhance = true,
            count = 1
        } = req.body;

        if (!user_id || !prompt) {
            return res.status(400).json({
                success: false,
                message: "user_id 和 prompt 不能为空"
            });
        }

        const preset = STYLE_PRESETS[style] || STYLE_PRESETS.general;
        const imgCount = Math.min(Math.max(parseInt(count) || 1, 1), 4); // 限制 1-4 张

        console.log(`🎨 图片生成请求 | 风格: ${preset.label} | 增强: ${enhance} | 数量: ${imgCount}`);
        console.log(`   原始 prompt: ${prompt.substring(0, 80)}...`);

        // Step 1: 中文翻译为英文
        let sdPrompt = prompt;
        let translated = false;
        if (hasChinese(prompt)) {
            try {
                console.log("   检测到中文，翻译中...");
                sdPrompt = await translateToEnglish(prompt);
                translated = true;
                console.log("   翻译结果:", sdPrompt);
            } catch (e) {
                console.warn("   翻译失败，使用原文:", e.message);
            }
        }

        // Step 2: 并行执行——提示词增强 + 负面提示词生成
        // 注意：各自独立 try/catch，一个失败不影响另一个
        let finalPrompt = sdPrompt;
        let finalNegative = negative_prompt || preset.default_negative;
        let enhanced = false;

        if (enhance) {
            console.log("   智能增强中...");

            // 并行但独立处理结果
            const [enhanceResult, negativeResult] = await Promise.allSettled([
                enhancePrompt(sdPrompt, preset.quality_tags, preset.style_guide),
                generateNegativePrompt(prompt, preset.default_negative)
            ]);

            if (enhanceResult.status === "fulfilled" && enhanceResult.value && enhanceResult.value.trim()) {
                finalPrompt = enhanceResult.value.trim();
                enhanced = true;
                console.log("   增强 prompt:", finalPrompt.substring(0, 100) + "...");
            } else if (enhanceResult.status === "rejected") {
                console.warn("   提示词增强失败:", enhanceResult.reason?.message);
            }

            if (negativeResult.status === "fulfilled" && negativeResult.value && negativeResult.value.trim()) {
                finalNegative = negativeResult.value.trim();
                if (negative_prompt && negative_prompt.trim()) {
                    finalNegative += ", " + negative_prompt.trim();
                }
                console.log("   负面提示词:", finalNegative.substring(0, 100) + "...");
            } else if (negativeResult.status === "rejected") {
                console.warn("   负面生成失败:", negativeResult.reason?.message);
            }
        }

        // Step 3: 调用 SD API
        console.log(`   调用 SD API | sampler: ${preset.sampler} | steps: ${preset.steps} | cfg: ${preset.cfg_scale}`);
        let sdData;
        try {
            const sdResp = await fetch(`${SD_API}/sdapi/v1/txt2img`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt: finalPrompt,
                    negative_prompt: finalNegative,
                    steps: preset.steps,
                    width: 512,
                    height: 512,
                    cfg_scale: preset.cfg_scale,
                    sampler_name: preset.sampler,
                    batch_size: imgCount
                }),
                signal: AbortSignal.timeout(120000)  // SD 生成最多等 2 分钟
            });

            if (!sdResp.ok) {
                const errText = await sdResp.text();
                throw new Error(`SD API 返回 ${sdResp.status}: ${errText.substring(0, 200)}`);
            }

            sdData = await sdResp.json();
        } catch (sdError) {
            console.error("   SD API 调用失败:", sdError.message);
            return res.status(500).json({
                success: false,
                message: "SD 图片生成服务异常，请确认 SD WebUI 已启动: " + sdError.message
            });
        }

        if (!sdData.images || sdData.images.length === 0) {
            return res.json({ success: false, message: "SD 未返回图片，请重试" });
        }

        console.log(`   SD 返回 ${sdData.images.length} 张图片`);

        // Step 4: 保存所有图片到文件和数据库
        const images = [];
        for (const img of sdData.images) {
            const filename = `ws_${Date.now()}_${crypto.randomBytes(4).toString("hex")}.png`;
            const filepath = path.join(__dirname, "public", "sd_images", filename);
            const dir = path.dirname(filepath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            const base64Data = img.replace(/^data:image\/\w+;base64,/, "");
            fs.writeFileSync(filepath, base64Data, "base64");

            const imageUrl = `/sd_images/${filename}`;

            // 写入数据库（存原始用户 prompt，负面提示词截断防止超长）
            const dbPrompt = (prompt || "").substring(0, 500);
            const dbNegative = (finalNegative || "").substring(0, 500);
            const [result] = await db.query(
                "INSERT INTO imageworks (user_id, prompt, negative_prompt, image_url) VALUES (?, ?, ?, ?)",
                [user_id, dbPrompt, dbNegative, imageUrl]
            );

            images.push({ id: result.insertId, image_url: imageUrl });
        }

        // 构建响应消息
        let message = "生成成功";
        const tags = [];
        if (translated) tags.push("中文已翻译");
        if (enhanced) tags.push("AI 已优化提示词");
        if (imgCount > 1) tags.push(`${imgCount}张图片`);
        if (tags.length) message += "（" + tags.join("，") + "）";

        res.json({
            success: true,
            message,
            data: {
                images,
                sd_prompt: finalPrompt,
                negative_prompt: finalNegative,
                style: style,
                enhanced
            }
        });

        console.log(`   ✅ 完成 | ${images.length} 张图片已保存`);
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
router.get("/image", async (req, res) => {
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
router.delete("/image/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { user_id } = req.query;
        if (!user_id) {
            return res.status(400).json({ success: false, message: "user_id 不能为空" });
        }
        // 查询图片路径并验证所有权
        const [imgRows] = await db.query("SELECT image_url FROM imageworks WHERE id = ? AND user_id = ?", [id, user_id]);
        if (imgRows.length === 0) {
            return res.status(404).json({ success: false, message: "作品不存在或无权删除" });
        }
        // 删除文件
        const filepath = path.join(__dirname, "public", imgRows[0].image_url);
        if (fs.existsSync(filepath)) {
            fs.unlinkSync(filepath);
        }
        await db.query("DELETE FROM imageworks WHERE id = ?", [id]);
        await db.query("DELETE FROM favorites WHERE work_type = 'image' AND work_id = ?", [id]);
        res.json({ success: true, message: "删除成功" });
    } catch (error) {
        console.error("删除图片错误:", error);
        res.status(500).json({ success: false, message: "删除失败" });
    }
});

// ==================== 云端图片生成（Plan A: SiliconFlow） ====================

/**
 * POST /works/cloud-image
 * 使用 SiliconFlow 云端模型生成图片
 * Body: { user_id, prompt, style?, enhance?, count?, model? }
 */
router.post("/cloud-image", async (req, res) => {
    try {
        const {
            user_id,
            prompt,
            style = "general",
            enhance = true,
            count = 1,
            model  // 可选，不传则自动推荐
        } = req.body;

        if (!user_id || !prompt) {
            return res.status(400).json({
                success: false,
                message: "user_id 和 prompt 不能为空"
            });
        }

        const imgCount = Math.min(Math.max(parseInt(count) || 1, 1), 4);
        const cloudModel = model || getRecommendedModel(style);

        console.log(`☁️  云端图片生成 | 模型: ${cloudModel} | 风格: ${style} | 增强: ${enhance} | 数量: ${imgCount}`);

        // Step 1: 提示词处理
        // 国产模型（Z-Image/ERNIE/Qwen）中文理解强，不需要翻译
        // 直接使用中文 prompt，效果更好
        let finalPrompt = prompt;
        let finalNegative = "";
        let enhanced = false;
        let translated = false;

        const isChineseModel = cloudModel.includes("Tongyi") || cloudModel.includes("Qwen") || cloudModel.includes("baidu");

        if (isChineseModel) {
            // 国产模型：保留中文，增强时也用中文语义
            if (enhance) {
                try {
                    const enhancedResult = await enhancePromptChinese(prompt, style);
                    if (enhancedResult && enhancedResult.trim()) {
                        finalPrompt = enhancedResult.trim();
                        enhanced = true;
                        console.log("   中文增强 prompt:", finalPrompt.substring(0, 100) + "...");
                    }
                } catch (e) {
                    console.warn("   中文增强失败:", e.message);
                }
            }
        } else {
            // 非国产模型：翻译为英文
            if (hasChinese(prompt)) {
                try {
                    finalPrompt = await translateToEnglish(prompt);
                    translated = true;
                    console.log("   翻译:", finalPrompt);
                } catch (e) {
                    console.warn("   翻译失败:", e.message);
                }
            }

            if (enhance) {
                const qualityTags = "masterpiece, best quality, highly detailed, 8k";
                try {
                    const enhancedResult = await enhancePrompt(finalPrompt, qualityTags, "");
                    if (enhancedResult && enhancedResult.trim()) {
                        finalPrompt = enhancedResult.trim();
                        enhanced = true;
                        console.log("   英文增强 prompt:", finalPrompt.substring(0, 100) + "...");
                    }
                } catch (e) {
                    console.warn("   增强失败:", e.message);
                }
            }
        }

        // Step 2: 调用 SiliconFlow 云端生成
        const cloudResult = await cloudGenerate({
            prompt: finalPrompt,
            negative_prompt: finalNegative,
            model: cloudModel,
            count: imgCount,
            image_size: "1024x1024"
        });

        // Step 3: 下载云端图片并保存到本地
        const images = [];
        for (const img of cloudResult.images) {
            // 下载图片
            let base64Data;
            if (img.url) {
                base64Data = await new Promise((resolve, reject) => {
                    const url = new URL(img.url);
                    const mod = url.protocol === "https:" ? https : http;
                    mod.get(url, (res) => {
                        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                            // 跟随重定向
                            const url2 = new URL(res.headers.location);
                            const mod2 = url2.protocol === "https:" ? https : http;
                            mod2.get(url2, (res2) => {
                                const chunks = [];
                                res2.on("data", c => chunks.push(c));
                                res2.on("end", () => resolve(Buffer.concat(chunks).toString("base64")));
                                res2.on("error", reject);
                            }).on("error", reject);
                            return;
                        }
                        const chunks = [];
                        res.on("data", c => chunks.push(c));
                        res.on("end", () => resolve(Buffer.concat(chunks).toString("base64")));
                        res.on("error", reject);
                    }).on("error", reject);
                });
            } else if (img.b64_json) {
                base64Data = img.b64_json;
            } else if (img.image) {
                base64Data = img.image.replace(/^data:image\/\w+;base64,/, "");
            } else {
                console.warn("   跳过未知格式的图片:", Object.keys(img));
                continue;
            }

            const filename = `ws_${Date.now()}_${crypto.randomBytes(4).toString("hex")}.png`;
            const filepath = path.join(__dirname, "public", "sd_images", filename);
            const dir = path.dirname(filepath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            fs.writeFileSync(filepath, base64Data, "base64");
            const imageUrl = `/sd_images/${filename}`;

            const dbPrompt = (prompt || "").substring(0, 500);
            const dbNegative = (finalNegative || "").substring(0, 500);
            const [result] = await db.query(
                "INSERT INTO imageworks (user_id, prompt, negative_prompt, image_url) VALUES (?, ?, ?, ?)",
                [user_id, dbPrompt, dbNegative, imageUrl]
            );

            images.push({ id: result.insertId, image_url: imageUrl });
        }

        let message = "云端生成成功";
        const tags = [];
        if (translated) tags.push("中文已翻译");
        if (enhanced) tags.push("AI 已优化");
        tags.push(`模型: ${cloudModel.split("/").pop()}`);
        if (tags.length) message += "（" + tags.join("，") + "）";

        res.json({
            success: true,
            message,
            data: {
                images,
                sd_prompt: finalPrompt,
                negative_prompt: finalNegative,
                cloud_model: cloudModel,
                style: style,
                enhanced,
                engine: "cloud"
            }
        });

        console.log(`   ✅ 云端生成完成 | ${images.length} 张图片已保存`);
    } catch (error) {
        console.error("云端生成图片错误:", error);
        res.status(500).json({
            success: false,
            message: "云端生成失败: " + error.message
        });
    }
});

/**
 * GET /works/cloud-models
 * 获取可用的云端模型列表
 */
router.get("/cloud-models", (req, res) => {
    res.json({
        success: true,
        data: {
            models: listImageModels()
        }
    });
});

// ==================== 提示词模板库（Plan C） ====================

/**
 * GET /works/prompts
 * 获取热门提示词模板
 * Query: ?keyword=  （可选搜索关键词）
 */
router.get("/prompts", (req, res) => {
    const { keyword } = req.query;
    if (keyword) {
        const results = searchPrompts(keyword);
        return res.json({
            success: true,
            data: { keyword, results, total: results.length }
        });
    }
    res.json({
        success: true,
        data: { categories: getPromptLibrary() }
    });
});

// ==================== 参考图搜索（Plan B: Unsplash） ====================

/**
 * GET /works/reference-images
 * 搜索参考图片
 * Query: ?query=&page=1&per_page=10
 */
router.get("/reference-images", async (req, res) => {
    try {
        const { query, page = 1, per_page = 10 } = req.query;
        if (!query) {
            return res.status(400).json({
                success: false,
                message: "query 不能为空"
            });
        }

        if (!UNSPLASH_ACCESS_KEY) {
            // 未配置 Unsplash Key，返回提示
            return res.json({
                success: true,
                message: "参考图搜索需要配置 UNSPLASH_ACCESS_KEY",
                data: {
                    hint: "请前往 https://unsplash.com/developers 注册应用获取 Access Key，然后设置到 server/.env 的 UNSPLASH_ACCESS_KEY",
                    results: []
                }
            });
        }

        const resp = await fetch(
            `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&page=${page}&per_page=${Math.min(per_page, 20)}&orientation=landscape`,
            {
                headers: {
                    "Authorization": `Client-ID ${UNSPLASH_ACCESS_KEY}`
                },
                signal: AbortSignal.timeout(10000)
            }
        );

        if (!resp.ok) {
            throw new Error(`Unsplash API 返回 ${resp.status}`);
        }

        const data = await resp.json();
        const results = (data.results || []).map(img => ({
            id: img.id,
            description: img.description || img.alt_description || "",
            thumb: img.urls.thumb,
            small: img.urls.small,
            regular: img.urls.regular,
            full: img.urls.full,
            width: img.width,
            height: img.height,
            color: img.color,
            photographer: img.user?.name || "",
            photographer_url: img.user?.links?.html || "",
            download_url: img.links?.download || ""
        }));

        res.json({
            success: true,
            data: {
                query,
                total: data.total || 0,
                total_pages: data.total_pages || 0,
                results
            }
        });
    } catch (error) {
        console.error("参考图搜索错误:", error);
        res.status(500).json({
            success: false,
            message: "参考图搜索失败: " + error.message
        });
    }
});

module.exports = router;
