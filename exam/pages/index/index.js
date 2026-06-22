// index.js
const config = require("../../config.js");
Page({
  data:{
    usernameTip: "",
    passwordTip: "",
    usernameTipColor: "",
    passwordTipColor: "",
    showPassword: false,
    loading: false
  },
  login: function(e){
    console.log("login start...");
    let username = e.detail.value.username;
    let password = e.detail.value.password;
    let that = this;

    // 清空上次提示
    this.setData({ usernameTip: "", passwordTip: "" });

    // 前端非空校验
    if(username==""){
      this.setData({
        usernameTip:"请输入用户名",
        usernameTipColor: "#ff4444"
      });
      return;
    }
    if(password==""){
      this.setData({
        passwordTip:"请输入密码",
        passwordTipColor: "#ff4444"
      });
      return;
    }

    this.setData({ loading: true });

    wx.request({
      url: `${config.baseUrl}/login`,
      method:"POST",
      timeout: config.defaultTimeout,
      data:{
        username: username,
        password: password
      },
      success: function(res){
        if(res.data.success){
          // 存储用户信息
          wx.setStorageSync('user', {
            id: res.data.data.id,
            username: res.data.data.username
          });
          wx.switchTab({
            url:"/pages/home/home"
          });
        }else{
          wx.showToast({
            title: res.data.message,
            icon: "none"
          });
        }
      },
      fail: function(){
        wx.showToast({
          title: "服务器连接失败",
          icon: "none"
        });
      },
      complete: function(){
        that.setData({ loading: false });
      }
    });
  },
  togglePassword: function(){
    this.setData({ showPassword: !this.data.showPassword });
  },
  usernameBlur:function(e){
    let username = e.detail.value;
    if(username==""){
      this.setData({
        usernameTip:"请输入用户名",
        usernameTipColor: "#ff4444"
      });
    }else{
      this.setData({
        usernameTip:""
      });
    }
  },
  passwordBlur:function(e){
    let password = e.detail.value;
    if(password==""){
      this.setData({
        passwordTip:"请输入密码",
        passwordTipColor: "#ff4444"
      });
    }else{
      this.setData({
        passwordTip:""
      });
    }
  },
  register: function(){
    console.log("register start...");
    wx.navigateTo({
      url: '/pages/register/register'
    });
  }
})
