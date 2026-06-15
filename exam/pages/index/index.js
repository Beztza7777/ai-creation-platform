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
    wx.request({
      url:"http://127.0.0.1:3000/login",
      method:"GET",
      data:{
        username: username,
        password: password
      },
      success: function(res){
        that.setData({
          message: res.data.message

        });
        wx.switchTab({
          url:"/pages/home/home"
        });
        console.log(that.data.message);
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
