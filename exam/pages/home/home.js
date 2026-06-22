// exam/pages/home/home.js
const config = require("../../config.js");
Page({
    data: {
        dailyText: "",
        dailyDesc: "",
        recentWorks: [],
        user: null,
        loading: false
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.reLaunch({ url: '/pages/index/index' });
            return;
        }
        this.setData({ user });
        this.loadDaily();
        this.loadRecentWorks();
    },

    // 下拉刷新
    onPullDownRefresh() {
        this.loadDaily();
        this.loadRecentWorks();
    },

    // 加载每日推荐
    loadDaily() {
        this.setData({ loading: true });
        wx.request({
            url: `${config.baseUrl}/ai/daily`,
            method: 'GET',
            timeout: config.aiTimeout,
            success: (res) => {
                if (res.statusCode === 200 && res.data.success && res.data.data) {
                    const lines = res.data.data.content.split('\n').filter(l => l.trim());
                    this.setData({
                        dailyText: lines[0] || '',
                        dailyDesc: lines[1] || ''
                    });
                } else {
                    this.setDefaultDaily();
                }
            },
            fail: () => {
                this.setDefaultDaily();
            },
            complete: () => {
                this.setData({ loading: false });
                wx.stopPullDownRefresh();
            }
        });
    },

    setDefaultDaily() {
        this.setData({
            dailyText: '今天也是充满创造力的一天 ✨',
            dailyDesc: '打开创作工具，释放你的灵感'
        });
    },

    // 加载最近作品（合并文案和图片，取最近3条）
    loadRecentWorks() {
        const user = this.data.user;
        if (!user) return;

        const recent = [];
        let completed = 0;
        let downloadTasks = [];
        const that = this;

        const finalize = () => {
            completed++;
            if (completed < 2) return;
            // 所有请求完成后，批量下载图片
            if (downloadTasks.length === 0) {
                recent.sort((a, b) => new Date(b.time) - new Date(a.time));
                that.setData({ recentWorks: recent.slice(0, 3) });
                return;
            }
            let downloaded = 0;
            downloadTasks.forEach(task => {
                wx.downloadFile({
                    url: task.httpUrl,
                    success: (df) => {
                        if (df.statusCode === 200) {
                            task.item.image_url = df.tempFilePath;
                        }
                    },
                    complete: () => {
                        downloaded++;
                        if (downloaded === downloadTasks.length) {
                            recent.sort((a, b) => new Date(b.time) - new Date(a.time));
                            that.setData({ recentWorks: recent.slice(0, 3) });
                        }
                    }
                });
            });
        };

        wx.request({
            url: `${config.baseUrl}/works/copy?user_id=${user.id}&page=1&size=3`,
            method: 'GET',
            timeout: config.defaultTimeout,
            success: (res) => {
                if (res.data.success && res.data.data.list.length > 0) {
                    res.data.data.list.forEach(item => {
                        recent.push({
                            type: 'copy',
                            id: item.id,
                            content: item.preview || item.content,
                            time: item.created_at
                        });
                    });
                }
            },
            complete: () => finalize()
        });

        wx.request({
            url: `${config.baseUrl}/works/image?user_id=${user.id}&page=1&size=3`,
            method: 'GET',
            timeout: config.defaultTimeout,
            success: (res) => {
                if (res.data.success && res.data.data.list.length > 0) {
                    res.data.data.list.forEach(item => {
                        const httpUrl = config.baseUrl + item.image_url;
                        const imgItem = {
                            type: 'image',
                            id: item.id,
                            image_url: httpUrl,
                            prompt: item.prompt,
                            time: item.created_at
                        };
                        recent.push(imgItem);
                        downloadTasks.push({ item: imgItem, httpUrl });
                    });
                }
            },
            complete: () => finalize()
        });
    },

    refreshDaily() {
        this.loadDaily();
    },

    goToCreate(e) {
        const tab = e.currentTarget.dataset.tab;
        if (tab !== undefined) {
            wx.setStorageSync('pendingCreateTab', tab);
        }
        wx.switchTab({ url: '/pages/create/create' });
    },
    goToChat() {
        wx.navigateTo({ url: '/pages/chat/chat' });
    },
    goToWorks() {
        wx.navigateTo({ url: '/pages/works/works' });
    }
});
