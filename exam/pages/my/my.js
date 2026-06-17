// exam/pages/my/my.js
Page({
    data: {
        user: null,
        stats: {
            copy_count: 0,
            image_count: 0,
            chat_count: 0,
            fav_count: 0
        }
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.switchTab({ url: '/pages/index/index' });
            return;
        }
        this.setData({ user });
        this.loadStats();
    },

    loadStats() {
        wx.request({
            url: `http://127.0.0.1:3000/stats?user_id=${this.data.user.id}`,
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    this.setData({ stats: res.data.data });
                }
            }
        });
    },

    goToWorks() {
        wx.navigateTo({ url: '/pages/works/works' });
    },
    goToFavorites() {
        wx.navigateTo({ url: '/pages/favorites/favorites' });
    },
    goToChatHistory() {
        wx.navigateTo({ url: '/pages/chat-history/chat-history' });
    },

    logout() {
        wx.showModal({
            title: '确认退出',
            content: '退出后需重新登录',
            success: (res) => {
                if (res.confirm) {
                    wx.removeStorageSync('user');
                    wx.switchTab({ url: '/pages/index/index' });
                }
            }
        });
    }
});
