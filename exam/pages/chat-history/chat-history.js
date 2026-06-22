// exam/pages/chat-history/chat-history.js
const config = require("../../config.js");
Page({
    data: {
        conversations: [],
        user: null,
        loading: false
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

    // 下拉刷新
    onPullDownRefresh() {
        this.loadList();
    },

    loadList() {
        this.setData({ loading: true });
        wx.request({
            url: `${config.baseUrl}/conversations?user_id=${this.data.user.id}`,
            method: 'GET',
            timeout: config.defaultTimeout,
            success: (res) => {
                if (res.data.success) {
                    this.setData({ conversations: res.data.data });
                }
            },
            complete: () => {
                this.setData({ loading: false });
                wx.stopPullDownRefresh();
            }
        });
    },

    viewChat(e) {
        const convId = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/chat/chat?conversation_id=${convId}`
        });
    }
});
