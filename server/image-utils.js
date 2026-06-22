// server/image-utils.js
// 图片保存公共函数

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const IMAGES_DIR = path.join(__dirname, "public", "sd_images");

/**
 * 确保图片存储目录存在
 */
function ensureDir() {
    if (!fs.existsSync(IMAGES_DIR)) {
        fs.mkdirSync(IMAGES_DIR, { recursive: true });
    }
}

/**
 * 保存 base64 图片到本地文件
 * @param {string} base64Data - 图片 base64 数据（纯 base64，不含 data:image 前缀）
 * @param {string} prefix - 文件名前缀，默认 "ws"
 * @returns {string} 相对于 public 的 URL 路径，如 "/sd_images/ws_12345678_abcd.png"
 */
function saveBase64Image(base64Data, prefix = "ws") {
    ensureDir();
    const filename = `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}.png`;
    const filepath = path.join(IMAGES_DIR, filename);

    // 去除可能的 data:image 前缀
    const cleaned = base64Data.replace(/^data:image\/\w+;base64,/, "");
    fs.writeFileSync(filepath, cleaned, "base64");

    return `/sd_images/${filename}`;
}

module.exports = { saveBase64Image, IMAGES_DIR };
