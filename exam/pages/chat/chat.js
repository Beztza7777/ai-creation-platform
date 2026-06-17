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

        const userMsg = { role: 'user', content: text };
        const messages = [...this.data.messages, userMsg];
        this.setData({ messages, inputText: '', loading: true });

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
            }
        });
    },

    newChat() {
        this.setData({
            messages: [],
            conversationId: 'conv_' + Date.now()
        });
        wx.showToast({ title: '新对话', icon: 'success' });
    }
});
