// app.js
const config = require("./config.js");

App({
    globalData: {
        config: config
    },

    onLaunch() {
        // 全局未捕获异常记录
        if (wx.onUnhandledRejection) {
            wx.onUnhandledRejection((res) => {
                console.error("未处理的 Promise 拒绝:", res.reason);
            });
        }
    },

    onError(error) {
        console.error("全局错误:", error);
    }
});
