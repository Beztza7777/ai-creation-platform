// exam/pages/chat/chat.js
const config = require("../../config.js");
const md = require("../../utils/md.js");
Page({
    data: {
        messages: [],
        inputText: '',
        conversationId: '',
        user: null,
        loading: false,
        lastInputText: ''  // 发送失败时保留输入内容
    },

    onLoad(options) {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.navigateBack();
            return;
        }
        const convId = options.conversation_id || 'conv_' + Date.now();
        this.setData({ user, conversationId: convId });
        if (options.conversation_id) {
            this.loadConversation(options.conversation_id);
        }
    },

    // 从服务器加载历史会话
    loadConversation(convId) {
        this.setData({ loading: true });
        wx.request({
            url: `${config.baseUrl}/conversations/${convId}?user_id=${this.data.user.id}`,
            method: 'GET',
            timeout: config.defaultTimeout,
            success: (res) => {
                if (res.data.success && res.data.data.length > 0) {
                    const messages = res.data.data.map(m => {
                        const time = new Date(m.created_at);
                        const timeStr = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`;
                        const isMd = m.role === 'assistant' && md.hasMarkdown(m.content);
                        return {
                            role: m.role,
                            content: m.content,
                            html: isMd ? md.parse(m.content) : '',
                            isMarkdown: isMd,
                            time: timeStr,
                            _timestamp: time.getTime()
                        };
                    });
                    // 计算时间和日期
                    messages.forEach((m, i) => {
                        m.showTime = i === 0 || (m._timestamp - messages[i - 1]._timestamp > 5 * 60 * 1000);
                        m.showDate = false; // 历史消息不显示日期分隔
                    });
                    this.setData({ messages });
                }
            },
            fail: () => {
                wx.showToast({ title: '加载历史失败', icon: 'none' });
            },
            complete: () => {
                this.setData({ loading: false });
            }
        });
    },

    onInput(e) {
        this.setData({ inputText: e.detail.value });
    },

    sendMessage() {
        const text = (this.data.inputText || this.data.lastInputText).trim();
        if (!text || this.data.loading) return;

        const now = new Date();
        const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

        const userMsg = {
            role: 'user',
            content: text,
            time: timeStr,
            showTime: this.shouldShowTime(now),
            showDate: this.shouldShowDate(now),
            dateLabel: this.getDateLabel(now),
            _timestamp: now.getTime()
        };
        const messages = [...this.data.messages, userMsg];
        this.setData({ messages, inputText: '', lastInputText: '', loading: true });

        const aiMessages = messages.slice(-30).map(m => ({
            role: m.role,
            content: m.content
        }));

        wx.request({
            url: `${config.baseUrl}/ai/chat`,
            method: 'POST',
            timeout: config.aiTimeout,
            data: {
                messages: aiMessages,
                conversation_id: this.data.conversationId,
                user_id: this.data.user.id
            },
            success: (res) => {
                if (res.data.success) {
                    const aiTime = new Date();
                    const aiTimeStr = `${aiTime.getHours().toString().padStart(2, '0')}:${aiTime.getMinutes().toString().padStart(2, '0')}`;
                    const content = res.data.data.reply;
                    const isMd = md.hasMarkdown(content);
                    const aiMsg = {
                        role: 'assistant',
                        content: content,
                        html: isMd ? md.parse(content) : '',
                        isMarkdown: isMd,
                        time: aiTimeStr,
                        showTime: this.shouldShowTime(aiTime),
                        showDate: this.shouldShowDate(aiTime),
                        dateLabel: this.getDateLabel(aiTime),
                        _timestamp: aiTime.getTime()
                    };
                    this.setData({
                        messages: [...this.data.messages, aiMsg],
                        conversationId: res.data.data.conversation_id
                    });
                } else {
                    wx.showToast({ title: res.data.message, icon: 'none' });
                    // 恢复输入内容
                    this.setData({ lastInputText: text });
                }
            },
            fail: () => {
                wx.showToast({ title: '发送失败', icon: 'none', duration: 2000 });
                this.setData({ lastInputText: text });
            },
            complete: () => {
                this.setData({ loading: false });
            }
        });
    },

    // 重试（重新发送上一条失败的消息）
    retryLast() {
        if (this.data.loading) return;
        this.sendMessage();
    },

    // 判断是否显示时间
    shouldShowTime(now) {
        const msgs = this.data.messages;
        if (msgs.length === 0) return true;
        const lastMsg = msgs[msgs.length - 1];
        if (!lastMsg._timestamp) return true;
        return now.getTime() - lastMsg._timestamp > 5 * 60 * 1000;
    },

    // 判断是否显示日期分隔
    shouldShowDate(now) {
        const msgs = this.data.messages;
        if (msgs.length === 0) return true;
        const lastMsg = msgs[msgs.length - 1];
        if (!lastMsg._timestamp) return true;
        const nowDate = new Date(now).toDateString();
        const lastDate = new Date(lastMsg._timestamp).toDateString();
        return nowDate !== lastDate;
    },

    // 日期标签
    getDateLabel(date) {
        const now = new Date();
        const d = new Date(date);
        const diff = Math.floor((now - d) / (24 * 60 * 60 * 1000));
        if (diff === 0) return '今天';
        if (diff === 1) return '昨天';
        return `${d.getFullYear()}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}`;
    },

    newChat() {
        if (this.data.messages.length === 0) return;
        wx.showModal({
            title: '新建对话',
            content: '当前对话内容将丢失，确定新建？',
            success: (res) => {
                if (res.confirm) {
                    this.setData({
                        messages: [],
                        conversationId: 'conv_' + Date.now(),
                        lastInputText: ''
                    });
                    wx.showToast({ title: '新对话', icon: 'success' });
                }
            }
        });
    }
});
