// exam/pages/favorites/favorites.js
const config = require("../../config.js");
Page({
    data: {
        tabIndex: 0,
        tabs: ['收藏的文案', '收藏的图片'],
        copyFavs: [],
        imageFavs: [],
        user: null,
        baseUrl: config.baseUrl,
        loading: false
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.navigateBack();
            return;
        }
        this.setData({ user });
        this.loadFavorites('copy');
        this.loadFavorites('image');
    },

    // 下拉刷新
    onPullDownRefresh() {
        this.loadFavorites('copy');
        this.loadFavorites('image');
    },

    onTabChange(e) {
        this.setData({ tabIndex: e.detail.index });
    },

    loadFavorites(type) {
        const that = this;
        this.setData({ loading: true });
        wx.request({
            url: `${config.baseUrl}/favorites?user_id=${this.data.user.id}&type=${type}`,
            method: 'GET',
            timeout: config.defaultTimeout,
            success: (res) => {
                if (res.data.success) {
                    const data = res.data.data;
                    if (type === 'copy') {
                        this.setData({ copyFavs: data });
                    } else {
                        // 先设置 URL，再异步下载到本地
                        const items = (data || []).map(item => ({
                            ...item,
                            image_url: item.image_url ? config.baseUrl + item.image_url : '',
                            localPath: ''  // 待下载
                        }));
                        this.setData({ imageFavs: items });
                        // 逐个下载到本地临时文件
                        items.forEach((item, i) => {
                            if (!item.image_url) return;
                            wx.downloadFile({
                                url: item.image_url,
                                success: (df) => {
                                    if (df.statusCode === 200) {
                                        const key = `imageFavs[${i}].localPath`;
                                        that.setData({ [key]: df.tempFilePath });
                                    }
                                }
                            });
                        });
                    }
                }
            },
            complete: () => {
                this.setData({ loading: false });
                wx.stopPullDownRefresh();
            }
        });
    },

    removeFav(e) {
        const favId = e.currentTarget.dataset.id;
        const type = e.currentTarget.dataset.type;
        wx.showModal({
            title: '取消收藏',
            content: '确定取消收藏？',
            success: (res) => {
                if (res.confirm) {
                    wx.request({
                        url: `${config.baseUrl}/favorites/${favId}?user_id=${this.data.user.id}`,
                        method: 'DELETE',
                        timeout: config.defaultTimeout,
                        success: () => {
                            wx.showToast({ title: '已取消', icon: 'success' });
                            this.loadFavorites(type);
                        }
                    });
                }
            }
        });
    }
});
