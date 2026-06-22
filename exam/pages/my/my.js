// exam/pages/my/my.js
const config = require("../../config.js");
Page({
    data: {
        user: null,
        stats: {
            copy_count: 0,
            image_count: 0,
            chat_count: 0,
            fav_count: 0
        },
        loading: false
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.reLaunch({ url: '/pages/index/index' });
            return;
        }
        this.setData({ user });
        this.loadStats();
    },

    // 下拉刷新
    onPullDownRefresh() {
        this.loadStats();
    },

    loadStats() {
        this.setData({ loading: true });
        wx.request({
            url: `${config.baseUrl}/stats?user_id=${this.data.user.id}`,
            method: 'GET',
            timeout: config.defaultTimeout,
            success: (res) => {
                if (res.data.success) {
                    this.setData({ stats: res.data.data });
                }
            },
            complete: () => {
                this.setData({ loading: false });
                wx.stopPullDownRefresh();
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
                    wx.reLaunch({ url: '/pages/index/index' });
                }
            }
        });
    }
});
