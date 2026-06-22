const express = require("express");
const router = express.Router();
const { post: httpPost, get: httpGet } = require("./http-client");
const { saveBase64Image } = require("./image-utils");

// SD WebUI API 地址（Stability Matrix 默认端口 7860）
const SD_API = "http://127.0.0.1:7860";

/**
 * POST /sd/txt2img
 * 文生图接口
 * Body: { prompt, negative_prompt?, steps?, width?, height?, cfg_scale? }
 */
router.post("/txt2img", async (req, res) => {
    try {
        const {
            prompt,
            negative_prompt = "",
            steps = 20,
            width = 512,
            height = 512,
            cfg_scale = 7
        } = req.body;

        if (!prompt) {
            return res.status(400).json({
                success: false,
                message: "prompt 不能为空"
            });
        }

        // 调用 SD WebUI API
        const response = await httpPost(`${SD_API}/sdapi/v1/txt2img`, {
            prompt,
            negative_prompt,
            steps,
            width,
            height,
            cfg_scale,
            sampler_name: "Euler a"
        });

        const data = response.json();

        if (!data.images || data.images.length === 0) {
            return res.json({
                success: false,
                message: "生成失败，SD 未返回图片"
            });
        }

        // 将 base64 保存为文件
        const imageUrl = saveBase64Image(data.images[0], "sd");

        res.json({
            success: true,
            message: "生成成功",
            data: {
                url: imageUrl,
                parameters: data.parameters
            }
        });

    } catch (error) {
        console.error("SD 生成图片错误:", error);
        res.status(500).json({
            success: false,
            message: "SD 服务连接失败，请确认 SD WebUI 已启动"
        });
    }
});

/**
 * GET /sd/health
 * 检查 SD 服务是否可用
 */
router.get("/health", async (req, res) => {
    try {
        const response = await httpGet(`${SD_API}/sdapi/v1/sd-models`);
        if (response.ok) {
            const data = response.json();
            res.json({
                success: true,
                message: "SD 服务正常",
                models: data.map(m => m.model_name)
            });
        } else {
            res.json({ success: false, message: "SD 服务异常" });
        }
    } catch (error) {
        res.json({ success: false, message: "SD 服务未启动" });
    }
});

module.exports = router;
