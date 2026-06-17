// index.js
const background = require("../../utils/background.js");
Page({
  data:{
    background: "",
    usernameTip: "",
    passwordTip: "",
    usernameTipColor: "",
    passwordTipColor: "",
    message:""
  },
  onShow: function(){
    this.setData({
      background : background.image
    });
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
        usernameTipColor: "red"
      });
      return;
    }
    if(password==""){
      this.setData({
        passwordTip:"请输入密码",
        passwordTipColor: "red"
      });
      return;
    }

    wx.request({
      url:"http://127.0.0.1:3000/login",
      method:"GET",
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
      }
    });
  },
  usernameBlur:function(e){
    let username = e.detail.value;
    if(username==""){
      this.setData({
        usernameTip:"请输入用户名",
        usernameTipColor: "red"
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
        passwordTipColor: "red"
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
