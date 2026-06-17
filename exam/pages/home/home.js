// exam/pages/home/home.js
Page({
    data: {
        dailyText: "",
        dailyDesc: "",
        recentWorks: [],
        user: null
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user) {
            wx.switchTab({ url: '/pages/index/index' });
            return;
        }
        this.setData({ user });
        this.loadDaily();
        this.loadRecentWorks();
    },

    // 加载每日推荐
    loadDaily() {
        wx.request({
            url: 'http://127.0.0.1:3000/ai/daily',
            method: 'GET',
            timeout: 20000,
            success: (res) => {
                if (res.statusCode === 200 && res.data.success && res.data.data) {
                    const lines = res.data.data.content.split('\n').filter(l => l.trim());
                    this.setData({
                        dailyText: lines[0] || '',
                        dailyDesc: lines[1] || ''
                    });
                } else {
                    // 服务端返回失败时用默认文案
                    this.setDefaultDaily();
                }
            },
            fail: () => {
                this.setDefaultDaily();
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

        const checkDone = () => {
            completed++;
            if (completed === 2) {
                recent.sort((a, b) => new Date(b.time) - new Date(a.time));
                this.setData({ recentWorks: recent.slice(0, 3) });
            }
        };

        wx.request({
            url: `http://127.0.0.1:3000/works/copy?user_id=${user.id}&page=1&size=3`,
            method: 'GET',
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
            complete: () => checkDone()
        });

        wx.request({
            url: `http://127.0.0.1:3000/works/image?user_id=${user.id}&page=1&size=3`,
            method: 'GET',
            success: (res) => {
                if (res.data.success && res.data.data.list.length > 0) {
                    res.data.data.list.forEach(item => {
                        const httpUrl = 'http://127.0.0.1:3000' + item.image_url;
                        const imgItem = {
                            type: 'image',
                            id: item.id,
                            image_url: httpUrl,  // 先用 HTTP（wx:if 降级）
                            prompt: item.prompt,
                            time: item.created_at
                        };
                        recent.push(imgItem);
                        // 下载到本地临时文件
                        wx.downloadFile({
                            url: httpUrl,
                            success: (df) => {
                                if (df.statusCode === 200) {
                                    imgItem.image_url = df.tempFilePath;
                                    this.setData({ recentWorks: recent.slice(0, 3) });
                                }
                            }
                        });
                    });
                }
            },
            complete: () => checkDone()
        });
    },

    // 刷新每日推荐
    refreshDaily() {
        this.loadDaily();
    },

    // 跳转
    goToCreate() {
        wx.switchTab({ url: '/pages/create/create' });
    },
    goToChat() {
        wx.navigateTo({ url: '/pages/chat/chat' });
    },
    goToWorks() {
        wx.navigateTo({ url: '/pages/works/works' });
    }
});
