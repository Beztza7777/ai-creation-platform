// server/deepseek.js
if (!process.env.DEEPSEEK_API_KEY) {
    console.warn("⚠ DEEPSEEK_API_KEY 未设置，AI 功能将不可用。请在 server/.env 文件中设置。");
}
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || "";
const https = require("https");

/**
 * 调用 DeepSeek Chat API
 * @param {Array} messages - 消息数组 [{role, content}]
 * @param {Object} options - 可选参数 {temperature, max_tokens}
 * @returns {string} AI 回复内容
 */
async function chat(messages, options = {}) {
    const { temperature = 0.7, max_tokens = 2000 } = options;

    const postData = JSON.stringify({
        model: "deepseek-chat",
        messages,
        temperature,
        max_tokens
    });

    return new Promise((resolve, reject) => {
        const req = https.request({
            hostname: "api.deepseek.com",
            path: "/v1/chat/completions",
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
                "Content-Length": Buffer.byteLength(postData)
            },
            timeout: 35000
        }, (res) => {
            let body = "";
            res.on("data", chunk => body += chunk);
            res.on("end", () => {
                if (res.statusCode !== 200) {
                    reject(new Error(`DeepSeek API 错误 (${res.statusCode}): ${body.substring(0, 300)}`));
                    return;
                }
                try {
                    const data = JSON.parse(body);
                    resolve(data.choices[0].message.content);
                } catch (e) {
                    reject(new Error("解析 DeepSeek 响应失败: " + e.message));
                }
            });
        });

        req.on("error", (e) => reject(new Error("DeepSeek 请求失败: " + e.message)));
        req.on("timeout", () => { req.destroy(); reject(new Error("DeepSeek 请求超时（35秒）")); });

        req.write(postData);
        req.end();
    });
}

/**
 * 生成文案
 * @param {string} style - 文案类型
 * @param {string} prompt - 用户输入的主题/关键词
 * @returns {string} 生成的文案
 */
async function generateCopy(style, prompt) {
    const systemPrompts = {
        "朋友圈文案": "你是一个朋友圈文案高手，擅长写有趣、有共鸣的朋友圈文案。根据用户主题生成 2-3 条不同风格的文案，每条用分隔线隔开。语言自然接地气。重要：回复语言必须与用户输入语言一致。",
        "广告语": "你是一个资深广告文案策划，擅长撰写吸引人的广告语和营销文案。请根据用户的产品/主题生成 2-3 条不同角度的广告文案，每条用分隔线隔开。重要：回复语言必须与用户输入语言一致。",
        "诗歌": "你是一个诗人，擅长写现代诗和古风诗词。请根据用户主题创作 1-2 首优美的诗歌。重要：回复语言必须与用户输入语言一致。",
        "自定义": "你是一个全能的文字创作者，请根据用户的要求自由创作。重要：回复语言必须与用户输入语言一致。"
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
            content: "你是一个温暖治愈的生活博主。每天给用户分享一句励志或治愈的文案，配合一段简短温暖的解读（50字以内）。输出格式：第一行是文案本身，第二行是简短解读。重要：回复语言必须与用户输入语言一致，默认使用中文。"
        },
        {
            role: "user",
            content: "请给我今天的每日一句。"
        }
    ];

    return chat(messages, { temperature: 0.9, max_tokens: 500 });
}

/**
 * 增强 SD 提示词（将简单描述扩展为高质量 SD 提示词）
 * @param {string} userPrompt - 用户原始描述（已翻译为英文）
 * @param {string} qualityTags - 质量标签，如 "masterpiece, best quality, 8k"
 * @param {string} styleGuide - 风格方向描述
 * @returns {string} 增强后的英文提示词
 */
async function enhancePrompt(userPrompt, qualityTags = "", styleGuide = "") {
    const styleHint = styleGuide ? `风格方向：${styleGuide}。` : "";
    const messages = [
        {
            role: "system",
            content: `你是一个 Stable Diffusion 提示词专家。将用户描述扩展为详细的英文 SD 提示词。

规则：
1. 只输出英文提示词，不要任何解释或开头语
2. 保留用户原意，在此基础上添加构图、光影、色彩、材质等细节
3. 必须自然融入这些质量标签：${qualityTags}
4. ${styleHint}
5. 使用英文逗号分隔的标签格式（tag1, tag2, tag3...）
6. 不超过 150 个词
7. 把最重要的标签放前面`
        },
        { role: "user", content: userPrompt }
    ];

    return await chat(messages, { temperature: 0.5, max_tokens: 300 });
}

/**
 * 智能生成负面提示词
 * @param {string} userPrompt - 用户想要生成的画面描述
 * @param {string} baseNegative - 基础负面提示词
 * @returns {string} 英文负面提示词
 */
async function generateNegativePrompt(userPrompt, baseNegative = "") {
    const baseNeg = baseNegative || "low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature";
    const messages = [
        {
            role: "system",
            content: `你是一个 Stable Diffusion 负面提示词专家。根据用户想生成的画面内容，生成匹配的英文负面提示词。

规则：
1. 只输出英文负面提示词，逗号分隔，不要任何解释
2. 必须包含基础负面词：${baseNeg}
3. 根据画面内容智能添加特定负面：
   - 人物类：extra fingers, mutated hands, bad hands, missing fingers, deformed face, extra limbs
   - 风景类：people, person, text, watermark
   - 动物类：bad anatomy, extra legs, missing legs
   - 食物类：ugly, deformed, burnt, messy
4. 不超过 100 个词`
        },
        { role: "user", content: `我想生成：${userPrompt}` }
    ];

    return await chat(messages, { temperature: 0.3, max_tokens: 200 });
}

/**
 * 中文提示词增强（用于国产模型：Z-Image/ERNIE/Qwen）
 * 将简短中文描述扩展为详细的自然语言画面描述
 * @param {string} userPrompt - 用户中文描述
 * @param {string} style - 风格 key
 * @returns {string} 增强后的中文描述
 */
async function enhancePromptChinese(userPrompt, style = "general") {
    const styleGuides = {
        general: "通用风格，保持用户原意",
        photorealistic: "写实摄影风格，强调真实光影、细节、质感、清晰度",
        anime: "日系动漫插画风格，强调鲜艳色彩、干净线条、唯美氛围",
        ink: "中国传统水墨画风格，强调写意笔触、留白意境、墨色晕染",
        cyberpunk: "赛博朋克风格，强调霓虹灯光、未来都市、高对比度、电影感"
    };
    const styleGuide = styleGuides[style] || styleGuides.general;

    const messages = [
        {
            role: "system",
            content: `你是一个AI绘画提示词优化专家。将用户的简短描述扩展为详细的中文画面描述，供AI图片生成模型使用。

重要规则：
1. 只输出优化后的中文描述，不要任何解释
2. 【必须】用户描述中的每个具体信息都不能改：主体是什么就是什么、颜色不能变、动作不能变、场景不能变、天气不能变——这是硬性要求
3. 你可以添加的只有：光影氛围、材质细节、构图视角、环境补充——但不能和用户已描述的内容冲突
4. 用自然流畅的中文句子描述
5. 风格方向：${styleGuide}
6. 不超过 100 字

反面示例：
用户说「橘猫」→ 你不能写「黑猫」或「白猫」
用户说「看雨」→ 你不能写「阳光洒落」
用户说「夜晚」→ 你不能写「午后暖阳」`
        },
        { role: "user", content: userPrompt }
    ];

    return await chat(messages, { temperature: 0.5, max_tokens: 300 });
}

module.exports = { chat, generateCopy, generateDaily, enhancePrompt, generateNegativePrompt, enhancePromptChinese };
