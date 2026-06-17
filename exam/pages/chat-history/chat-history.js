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
