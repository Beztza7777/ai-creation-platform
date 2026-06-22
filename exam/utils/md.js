// 简单 Markdown → HTML 转换（适用于微信 rich-text）
const md = {
    parse(text) {
        if (!text) return '';
        let html = text
            // 转义 HTML
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            // 代码块 ```...```
            .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
            // 行内代码 `...`
            .replace(/`([^`]+)`/g, '<code style="background:#f0f0f0;padding:2rpx 8rpx;border-radius:4rpx;">$1</code>')
            // 粗体 **...**
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            // 斜体 *...*
            .replace(/\*([^*]+)\*/g, '<em>$1</em>')
            // 标题 ### ...
            .replace(/^### (.+)$/gm, '<h3 style="font-size:30rpx;font-weight:bold;margin:12rpx 0;">$1</h3>')
            .replace(/^## (.+)$/gm, '<h2 style="font-size:34rpx;font-weight:bold;margin:16rpx 0;">$1</h2>')
            .replace(/^# (.+)$/gm, '<h1 style="font-size:38rpx;font-weight:bold;margin:20rpx 0;">$1</h1>')
            // 无序列表
            .replace(/^- (.+)$/gm, '<li style="margin-left:20rpx;">$1</li>')
            // 有序列表
            .replace(/^\d+\. (.+)$/gm, '<li style="margin-left:20rpx;">$1</li>')
            // 换行
            .replace(/\n\n/g, '<br/><br/>')
            .replace(/\n/g, '<br/>');

        return html;
    },

    // 检查是否包含 markdown 语法
    hasMarkdown(text) {
        return /[*#`\->]/.test(text) && /(\*\*|`|```|^#{1,3}\s|^- |^\d+\. )/m.test(text);
    }
};

module.exports = md;
