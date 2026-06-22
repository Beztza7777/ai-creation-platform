// exam/pages/create/create.js
const config = require("../../config.js");
Page({
    data: {
        tabIndex: 0,
        tabs: ['文案生成', '图片生成'],

        // 文案相关
        styles: ['朋友圈文案', '广告语', '诗歌', '自定义'],
        styleIndex: 0,
        copyPrompt: '',
        copyResult: '',
        copyLoading: false,
        copyWorkId: null,  // 已保存的作品 ID，避免重复保存

        // 图片相关
        imgPrompt: '',
        imgNegative: '',
        imgResults: [],          // 多图结果 [{id, localPath, httpUrl, image_url}]
        imgLoading: false,
        imgStyle: 'general',     // 当前选中的风格
        imgStyles: [
            { key: 'general', label: '🎨 通用' },
            { key: 'photorealistic', label: '📷 写实' },
            { key: 'anime', label: '🎭 动漫' },
            { key: 'ink', label: '🖌️ 水墨' },
            { key: 'cyberpunk', label: '🌃 赛博' }
        ],
        enhanceEnabled: true,    // 智能增强开关
        imgCount: 1,             // 生成数量

        // 引擎选择
        engine: 'local',         // 'local' | 'cloud'
        engines: [
            { key: 'local', label: '🏠 本地SD' },
            { key: 'cloud', label: '☁️ 云端增强' }
        ],
        cloudModels: [],         // 云端模型列表
        cloudModel: '',          // 选中的云端模型（空=自动推荐）

        // 提示词模板
        showPromptLib: false,
        promptCategories: [],    // 提示词分类列表
        activePromptCat: '',     // 当前展开的分类

        // 参考图
        showRefSearch: false,
        refQuery: '',
        refResults: [],
        refLoading: false,

        user: null
    },

    onShow() {
        const user = wx.getStorageSync('user');
        if (!user || !user.id) {
            wx.reLaunch({ url: '/pages/index/index' });
            return;
        }
        this.setData({ user });
        this.loadCloudModels();
        // 从首页入口深链切换到指定 tab
        const pendingTab = wx.getStorageSync('pendingCreateTab');
        if (pendingTab !== undefined && pendingTab !== '') {
            this.setData({ tabIndex: parseInt(pendingTab) });
            wx.removeStorageSync('pendingCreateTab');
        }
    },

    // 加载云端模型列表
    loadCloudModels() {
        wx.request({
            url: `${config.baseUrl}/works/cloud-models`,
            method: 'GET',
            timeout: config.defaultTimeout,
            success: (res) => {
                if (res.data.success && res.data.data.models) {
                    this.setData({ cloudModels: res.data.data.models });
                }
            }
        });
    },

    // 检查登录状态，未登录则提示并跳转
    checkAuth() {
        if (!this.data.user || !this.data.user.id) {
            wx.showToast({ title: '请先登录', icon: 'none' });
            wx.reLaunch({ url: '/pages/index/index' });
            return false;
        }
        return true;
    },

    // 通过 tab-bar 组件切换
    onTabChange(e) {
        this.setData({ tabIndex: e.detail.index });
    },

    selectStyle(e) {
        this.setData({ styleIndex: parseInt(e.currentTarget.dataset.index) });
    },

    onCopyInput(e) {
        this.setData({ copyPrompt: e.detail.value });
    },

    generateCopy() {
        if (!this.data.copyPrompt.trim()) {
            wx.showToast({ title: '请输入主题或关键词', icon: 'none' });
            return;
        }
        this.setData({ copyLoading: true, copyResult: '', copyWorkId: null });

        wx.request({
            url: `${config.baseUrl}/ai/copy`,
            method: 'POST',
            timeout: config.aiTimeout,
            data: {
                style: this.data.styles[this.data.styleIndex],
                prompt: this.data.copyPrompt
            },
            success: (res) => {
                if (res.data.success) {
                    this.setData({ copyResult: res.data.data.content });
                } else {
                    wx.showToast({ title: res.data.message, icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '服务连接失败', icon: 'none' });
            },
            complete: () => {
                this.setData({ copyLoading: false });
            }
        });
    },

    saveCopy() {
        if (!this.checkAuth()) return;
        wx.request({
            url: `${config.baseUrl}/works/copy`,
            method: 'POST',
            timeout: config.defaultTimeout,
            data: {
                user_id: this.data.user.id,
                style: this.data.styles[this.data.styleIndex],
                prompt: this.data.copyPrompt,
                content: this.data.copyResult
            },
            success: (res) => {
                if (res.data.success) {
                    this.setData({ copyWorkId: res.data.data.id });
                    wx.showToast({ title: '已保存', icon: 'success' });
                }
            },
            fail: () => {
                wx.showToast({ title: '保存失败', icon: 'none' });
            }
        });
    },

    copyText() {
        wx.setClipboardData({
            data: this.data.copyResult,
            success: () => {
                wx.showToast({ title: '已复制', icon: 'success' });
            }
        });
    },

    favCopy() {
        if (!this.checkAuth()) return;
        const that = this;
        // 如果已经保存过，直接收藏
        if (this.data.copyWorkId) {
            this.doFavorite(this.data.copyWorkId);
            return;
        }
        // 未保存：先保存再收藏
        wx.request({
            url: `${config.baseUrl}/works/copy`,
            method: 'POST',
            data: {
                user_id: this.data.user.id,
                style: this.data.styles[this.data.styleIndex],
                prompt: this.data.copyPrompt,
                content: this.data.copyResult
            },
            success: (res) => {
                if (res.data.success) {
                    this.setData({ copyWorkId: res.data.data.id });
                    this.doFavorite(res.data.data.id);
                }
            }
        });
    },

    doFavorite(workId) {
        wx.request({
            url: `${config.baseUrl}/favorites`,
            method: 'POST',
            data: {
                user_id: this.data.user.id,
                work_type: 'copy',
                work_id: workId
            },
            success: (r) => {
                if (r.data.success) {
                    wx.showToast({ title: '已收藏', icon: 'success' });
                } else {
                    wx.showToast({ title: r.data.message, icon: 'none' });
                }
            }
        });
    },

    // ==================== 图片生成 ====================

    // 引擎选择
    selectEngine(e) {
        const engine = e.currentTarget.dataset.key;
        // 切换引擎时重置数量（云端最多 2 张）
        const imgCount = engine === 'cloud' && this.data.imgCount > 2 ? 1 : this.data.imgCount;
        this.setData({ engine, imgCount });
    },

    // 云端模型选择
    selectCloudModel(e) {
        this.setData({ cloudModel: e.currentTarget.dataset.key });
    },

    // 提示词模板面板
    togglePromptLib() {
        if (!this.data.showPromptLib && this.data.promptCategories.length === 0) {
            this.loadPrompts();
        }
        this.setData({ showPromptLib: !this.data.showPromptLib });
    },

    loadPrompts() {
        wx.request({
            url: `${config.baseUrl}/works/prompts`,
            method: 'GET',
            timeout: config.defaultTimeout,
            success: (res) => {
                if (res.data.success && res.data.data.categories) {
                    this.setData({ promptCategories: res.data.data.categories });
                }
            }
        });
    },

    togglePromptCat(e) {
        const cat = e.currentTarget.dataset.cat;
        this.setData({
            activePromptCat: this.data.activePromptCat === cat ? '' : cat
        });
    },

    applyPrompt(e) {
        const { text, negative, style } = e.currentTarget.dataset;
        this.setData({
            imgPrompt: text,
            imgNegative: negative || '',
            imgStyle: style || 'general',
            showPromptLib: false
        });
        wx.showToast({ title: '已套用模板', icon: 'success' });
    },

    // 参考图搜索
    toggleRefSearch() {
        this.setData({ showRefSearch: !this.data.showRefSearch, refQuery: '', refResults: [] });
    },

    onRefQueryInput(e) {
        this.setData({ refQuery: e.detail.value });
    },

    searchRefImages() {
        if (!this.data.refQuery.trim()) return;
        this.setData({ refLoading: true, refResults: [] });
        wx.request({
            url: `${config.baseUrl}/works/reference-images`,
            method: 'GET',
            timeout: config.defaultTimeout,
            data: { query: this.data.refQuery, per_page: 12 },
            success: (res) => {
                if (res.data.success && res.data.data.results) {
                    this.setData({ refResults: res.data.data.results });
                } else if (res.data.message) {
                    wx.showToast({ title: res.data.message, icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '搜索失败', icon: 'none' });
            },
            complete: () => {
                this.setData({ refLoading: false });
            }
        });
    },

    selectRefImage(e) {
        const item = e.currentTarget.dataset.item;
        // 将参考图描述填入 prompt，附加构图参考
        const desc = item.description || this.data.refQuery;
        const currentPrompt = this.data.imgPrompt;
        const refHint = currentPrompt ? currentPrompt : desc;
        this.setData({
            imgPrompt: refHint,
            showRefSearch: false
        });
        wx.showToast({ title: '已填入参考描述', icon: 'success' });
    },

    // 风格选择
    selectImgStyle(e) {
        this.setData({ imgStyle: e.currentTarget.dataset.key });
    },

    // 智能增强开关
    toggleEnhance(e) {
        this.setData({ enhanceEnabled: e.detail.value });
    },

    // 生成数量选择
    selectImgCount(e) {
        this.setData({ imgCount: parseInt(e.currentTarget.dataset.count) });
    },

    onImgPromptInput(e) {
        this.setData({ imgPrompt: e.detail.value });
    },
    onImgNegativeInput(e) {
        this.setData({ imgNegative: e.detail.value });
    },

    generateImage() {
        if (!this.checkAuth()) return;
        if (!this.data.imgPrompt.trim()) {
            wx.showToast({ title: '请输入图片描述词', icon: 'none' });
            return;
        }
        this.setData({ imgLoading: true, imgResults: [] });

        const isCloud = this.data.engine === 'cloud';
        const url = isCloud
            ? `${config.baseUrl}/works/cloud-image`
            : `${config.baseUrl}/works/image`;

        wx.request({
            url: url,
            method: 'POST',
            timeout: config.imageTimeout,
            data: {
                user_id: this.data.user.id,
                prompt: this.data.imgPrompt,
                negative_prompt: this.data.imgNegative,
                style: this.data.imgStyle,
                enhance: this.data.enhanceEnabled,
                count: this.data.imgCount,
                model: this.data.cloudModel || undefined  // 云端模型（空则自动推荐）
            },
            success: (res) => {
                if (res.data.success) {
                    const images = res.data.data.images;
                    const results = [];
                    let downloaded = 0;
                    const updateResults = () => {
                        this.setData({ imgResults: [...results] });
                    };

                    images.forEach((img, i) => {
                        const httpUrl = config.baseUrl + img.image_url;
                        const item = {
                            id: img.id,
                            image_url: img.image_url,
                            httpUrl: httpUrl,
                            localPath: httpUrl,  // 默认 HTTP（降级用）
                            index: i
                        };
                        results.push(item);

                        // 下载到本地临时文件
                        wx.downloadFile({
                            url: httpUrl,
                            success: (df) => {
                                if (df.statusCode === 200) {
                                    item.localPath = df.tempFilePath;
                                    updateResults();
                                }
                            },
                            complete: () => {
                                downloaded++;
                                if (downloaded === images.length) {
                                    updateResults();
                                }
                            }
                        });
                    });

                    this.setData({ imgResults: [...results] });
                    wx.showToast({ title: `已生成 ${images.length} 张图片`, icon: 'success' });
                } else {
                    wx.showToast({ title: res.data.message || '生成失败', icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '服务连接失败', icon: 'none' });
            },
            complete: () => {
                this.setData({ imgLoading: false });
            }
        });
    },

    saveImage(e) {
        const index = e.currentTarget.dataset.index;
        const item = this.data.imgResults[index];
        if (!item) return;

        // 优先使用本地临时路径，避免重复下载
        const filePath = item.localPath && item.localPath !== item.httpUrl ? item.localPath : item.httpUrl;
        wx.saveImageToPhotosAlbum({
            filePath: filePath,
            success: () => {
                wx.showToast({ title: '已保存到相册', icon: 'success' });
            },
            fail: () => {
                wx.showToast({ title: '保存失败，请检查相册权限', icon: 'none' });
            }
        });
    },

    // 图片全屏预览
    previewImage(e) {
        const index = e.currentTarget.dataset.index;
        const item = this.data.imgResults[index];
        if (!item) return;
        const urls = this.data.imgResults.map(r => r.localPath || r.httpUrl);
        wx.previewImage({
            current: urls[index],
            urls: urls
        });
    },

    favImage(e) {
        if (!this.checkAuth()) return;
        const index = e.currentTarget.dataset.index;
        const item = this.data.imgResults[index];
        if (!item) return;

        wx.request({
            url: `${config.baseUrl}/favorites`,
            method: 'POST',
            data: {
                user_id: this.data.user.id,
                work_type: 'image',
                work_id: item.id
            },
            success: (res) => {
                if (res.data.success) {
                    wx.showToast({ title: '已收藏', icon: 'success' });
                } else {
                    wx.showToast({ title: res.data.message || '收藏失败', icon: 'none' });
                }
            }
        });
    }
});
