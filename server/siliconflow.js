// server/siliconflow.js
// 硅基流动 (SiliconFlow) 云端图片生成 API
// 文档: https://docs.siliconflow.cn/api-reference/images/images-generations

const https = require("https");
const SILICONFLOW_API_KEY = process.env.SILICONFLOW_API_KEY || "";

if (!SILICONFLOW_API_KEY) {
    console.warn("⚠ SILICONFLOW_API_KEY 未设置，云端图片生成功能将不可用。请在 server/.env 文件中设置。");
}

// 可用图片生成模型（按质量排序）
const IMAGE_MODELS = {
    zimage_turbo: {
        id: "Tongyi-MAI/Z-Image-Turbo",
        label: "Z-Image Turbo (极速 ⚡)",
        description: "通义自研，极速出图，中文理解强",
        recommended: false,
        quality: "good",
        speed: "fast"
    },
    zimage: {
        id: "Tongyi-MAI/Z-Image",
        label: "Z-Image (推荐 ⭐)",
        description: "通义自研，高质量出图，中文原生支持",
        recommended: true,
        quality: "excellent",
        speed: "normal"
    },
    ernie_image: {
        id: "baidu/ERNIE-Image-Turbo",
        label: "ERNIE Image Turbo",
        description: "百度文心，中文语义理解优秀",
        recommended: false,
        quality: "good",
        speed: "fast"
    },
    qwen_image: {
        id: "Qwen/Qwen-Image",
        label: "Qwen Image",
        description: "阿里千问，多模态理解能力强",
        recommended: false,
        quality: "good",
        speed: "normal"
    }
};

// 风格 → 最佳模型推荐映射（Plan D）
const STYLE_MODEL_MAP = {
    general: "Tongyi-MAI/Z-Image",
    photorealistic: "Tongyi-MAI/Z-Image",
    anime: "Tongyi-MAI/Z-Image-Turbo",
    ink: "Tongyi-MAI/Z-Image",
    cyberpunk: "Tongyi-MAI/Z-Image"
};

/**
 * 列出可用的图片生成模型
 * @returns {Array} 模型列表
 */
function listImageModels() {
    return Object.entries(IMAGE_MODELS).map(([key, m]) => ({
        key,
        id: m.id,
        label: m.label,
        description: m.description,
        recommended: m.recommended
    }));
}

/**
 * 根据风格获取推荐模型 ID
 * @param {string} style - 风格 key
 * @returns {string} 模型 ID
 */
function getRecommendedModel(style) {
    return STYLE_MODEL_MAP[style] || STYLE_MODEL_MAP.general;
}

/**
 * 调用 SiliconFlow 云端生成图片
 * @param {Object} params
 * @param {string} params.prompt - 英文提示词
 * @param {string} params.negative_prompt - 负面提示词
 * @param {string} params.model - 模型 ID
 * @param {number} params.count - 生成数量 (1-4)
 * @param {string} params.image_size - 图片尺寸
 * @returns {Promise<Object>} { images: [{url}], seed, model }
 */
async function generateImage(params = {}) {
    const {
        prompt,
        negative_prompt = "",
        model = "Tongyi-MAI/Z-Image",
        count = 1,
        image_size = "1024x1024"
    } = params;

    if (!SILICONFLOW_API_KEY) {
        throw new Error("SILICONFLOW_API_KEY 未配置");
    }

    if (!prompt) {
        throw new Error("prompt 不能为空");
    }

    const batchSize = Math.min(Math.max(parseInt(count) || 1, 1), 4);

    console.log(`☁️  SiliconFlow 生成 | 模型: ${model} | 数量: ${batchSize} | 尺寸: ${image_size}`);

    const body = {
        model,
        prompt,
        image_size,
        batch_size: batchSize,
        seed: Math.floor(Math.random() * 2147483647)
    };

    if (negative_prompt) {
        body.negative_prompt = negative_prompt;
    }

    const postData = JSON.stringify(body);

    return new Promise((resolve, reject) => {
        const req = https.request({
            hostname: "api.siliconflow.cn",
            path: "/v1/images/generations",
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${SILICONFLOW_API_KEY}`,
                "Content-Length": Buffer.byteLength(postData)
            },
            timeout: 120000
        }, (res) => {
            let rawBody = "";
            res.on("data", chunk => rawBody += chunk);
            res.on("end", () => {
                if (res.statusCode !== 200) {
                    console.error("   SiliconFlow API 错误:", res.statusCode, rawBody.substring(0, 300));
                    reject(new Error(`SiliconFlow API 返回 ${res.statusCode}: ${rawBody.substring(0, 300)}`));
                    return;
                }

                try {
                    const data = JSON.parse(rawBody);
                    if (!data.images || data.images.length === 0) {
                        reject(new Error("SiliconFlow 未返回图片"));
                        return;
                    }

                    console.log(`   ✅ 云端返回 ${data.images.length} 张图片 | seed: ${data.seed}`);

                    resolve({
                        images: data.images,
                        seed: data.seed,
                        model: model,
                        timings: data.timings
                    });
                } catch (e) {
                    reject(new Error("解析 SiliconFlow 响应失败: " + e.message));
                }
            });
        });

        req.on("error", (e) => reject(new Error("SiliconFlow 请求失败: " + e.message)));
        req.on("timeout", () => { req.destroy(); reject(new Error("SiliconFlow 请求超时（120秒）")); });

        req.write(postData);
        req.end();
    });
}

module.exports = {
    generateImage,
    listImageModels,
    getRecommendedModel,
    IMAGE_MODELS,
    STYLE_MODEL_MAP
};
