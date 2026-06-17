// exam/pages/works/works.js
Page({
    data: {
        tabIndex: 0,
        tabs: ['文案作品', '图片作品'],
        copyList: [],
        imageList: [],
        user: null
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.navigateBack();
            return;
        }
        this.setData({ user });
        this.loadCopies();
        this.loadImages();
    },

    switchTab(e) {
        this.setData({ tabIndex: parseInt(e.currentTarget.dataset.index) });
    },

    loadCopies() {
        wx.request({
            url: `http://127.0.0.1:3000/works/copy?user_id=${this.data.user.id}&page=1&size=50`,
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    this.setData({ copyList: res.data.data.list });
                }
            }
        });
    },

    loadImages() {
        wx.request({
            url: `http://127.0.0.1:3000/works/image?user_id=${this.data.user.id}&page=1&size=50`,
            method: 'GET',
            success: (res) => {
                if (res.data.success) {
                    const list = res.data.data.list;
                    // 下载每张图片到本地，避免 HTTP 被拦截
                    list.forEach(item => {
                        item.localPath = 'http://127.0.0.1:3000' + item.image_url; // 默认
                        wx.downloadFile({
                            url: 'http://127.0.0.1:3000' + item.image_url,
                            success: (df) => {
                                if (df.statusCode === 200) {
                                    item.localPath = df.tempFilePath;
                                    this.setData({ imageList: list });
                                }
                            }
                        });
                    });
                    this.setData({ imageList: list });
                }
            }
        });
    },

    viewCopy(e) {
        const item = e.currentTarget.dataset.item;
        wx.showModal({
            title: item.style || '文案',
            content: item.content,
            showCancel: false,
            confirmText: '关闭'
        });
    },

    deleteCopy(e) {
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: '确认删除',
            content: '删除后不可恢复',
            success: (res) => {
                if (res.confirm) {
                    wx.request({
                        url: `http://127.0.0.1:3000/works/copy/${id}?user_id=${this.data.user.id}`,
                        method: 'DELETE',
                        success: () => {
                            wx.showToast({ title: '已删除', icon: 'success' });
                            this.loadCopies();
                        }
                    });
                }
            }
        });
    },

    deleteImage(e) {
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: '确认删除',
            content: '删除后不可恢复',
            success: (res) => {
                if (res.confirm) {
                    wx.request({
                        url: `http://127.0.0.1:3000/works/image/${id}?user_id=${this.data.user.id}`,
                        method: 'DELETE',
                        success: () => {
                            wx.showToast({ title: '已删除', icon: 'success' });
                            this.loadImages();
                        }
                    });
                }
            }
        });
    }
});
