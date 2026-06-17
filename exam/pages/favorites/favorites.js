// exam/pages/favorites/favorites.js
Page({
    data: {
        tabIndex: 0,
        tabs: ['收藏的文案', '收藏的图片'],
        copyFavs: [],
        imageFavs: [],
        user: null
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

    switchTab(e) {
        this.setData({ tabIndex: parseInt(e.currentTarget.dataset.index) });
    },

    loadFavorites(type) {
        wx.request({
            url: `http://127.0.0.1:3000/favorites?user_id=${this.data.user.id}&type=${type}`,
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    if (type === 'copy') {
                        this.setData({ copyFavs: res.data.data });
                    } else {
                        this.setData({ imageFavs: res.data.data });
                    }
                }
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
                        url: `http://127.0.0.1:3000/favorites/${favId}?user_id=${this.data.user.id}`,
                        method: 'DELETE',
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
