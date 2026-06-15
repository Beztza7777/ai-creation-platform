// pages/register/register.js
const background = require("../../utils/backgroundregister.js");
Page({
  data:{
    background:"",
    usernameTip: "",
    passwordTip: "",
    repasswordTip: "",
    usernameTipColor: "",
    passwordTipColor: "",
    repasswordTipColor: "",
    password:"",
    usernameRepeat: false
  },
  onShow: function(){
    this.setData({
      background : background.image
    });
  },
  register: function(e){
    console.log("register start...");
    console.log(e);
    let username = e.detail.value.username;
    let password = e.detail.value.password;
    let repassword = e.detail.value.repassword;
    let usernameFlag = this.checkUsername(username);
    let passwordFlag = this.checkPassword(password);
    let repasswordFlag = this.checkRepassword(password,repassword);
    console.log(usernameFlag);
    console.log(passwordFlag);
    console.log(repasswordFlag);
    if(this.data.usernameRepeat){
      this.setData({
        usernameTip:"用户名已存在",
        usernameTipColor:"red"
      });
      return false;
    }
    if(!usernameFlag || !passwordFlag || !repasswordFlag){
      return false;
    }
    console.log("可以注册");
    wx.request({
      url: "http://localhost:3000/register?",
      method: "GET",
      data:{
        username: username,
        password: password,
      },
      success: function(res){
        if(res.data.success){
          wx.showToast({
            title:"注册成功",
            icon:"none",
            duration:3000
          });
          setTimeout (() => {
            wx.navigateBack({
              delta:1
            });
          },3000);
        }else{
          wx.showToast({
            title:"注册失败",
            icon:"none",
            duration: 3000
          });
        }
      },
      fail: function(){
        wx.showToast({
          title: "服务器连接失败",
          icon: "none",
          duration: 3000
        })
      }
    });
  },
  usernameBlur: function(e){
    let username = e.detail.value;
    if(this.checkUsername(username)){
      this.checkUsernameRepeat(username);
    }
    // this.checkUsername(e.detail.value);
  },
  checkUsername: function(username){
    let reg =/^[a-zA-Z0-9]\w{5,29}$/;
    let flag = reg.test(username);
    console.log(flag);
    if(username === ""){
      this.setData({
        usernameTip: "用户名不能为空",
        usernameTipColor:"red"
      });
      return false;
    }
    if(!flag){
      this.setData({
        usernameTip: "用户名由6-30位英文字母和数字组成",
        usernameTipColor:"red"
      });
      return false;
    }
    this.setData({
      usernameTip:"用户名格式正确",
      usernameTipColor:"green"
    })
    return true;
  },
  checkUsernameRepeat: function(username){
    console.log("checkUsernameRepeat start ...");
    let that = this;
    wx.request({
      url:"http://localhost:3000/checkUsername",
      data:{
        username: username
      },
      success: function(res){
        if(res.data.success){
          that.setData({
          usernameTip:res.data.message,
          usernameTipColor:"green",
          usernameRepeat: false
        });
        }else{
          that.setData({
          usernameTip:res.data.message,
          usernameTipColor:"red",
          usernameRepeat: true
        });
        }
      },
      fail: function(){
        this.setData({
          usernameTip:"服务器连接失败",
          usernameTipColor:"red",
          usernameRepeat: true
        })
      },
    });
  },
  passwordBlur: function(e){
    this.checkPassword(e.detail.value);
  },
  checkPassword: function(password){
    console.log(password);
    this.setData({
      password : password
    });
    let reg = /^(?=.*[a-zA-Z])(?=.*[0-9])[\S]{6,30}$/;
    let flag = reg.test(password);
    console.log(flag);
    if(password === ""){
      this.setData({
        passwordTip: "密码不能为空",
        passwordTipColor:"red"
            });
          return false;
    }
    if(!flag){
      this.setData({
        passwordTip: "密码由6-30位的英文、数字和特色字符组成",
        passwordTipColor:"red"
            });
          return false;
    }
    this.setData({
      passwordTip: "密码格式正确",
      passwordTipColor:"green"
          });
      return true;
  },
  repasswordBlur: function(e){
    this.checkRepassword(this.data.password, e.detail.value);
  },
  checkRepassword: function(password,repassword){
    console.log(password);
    console.log(repassword);
    if(repassword ===""){
      this.setData({
        repasswordTip: "重复密码不能为空",
        repasswordTipColor:"red"
            });
        return false;
    }
    if(password !== repassword){
      this.setData({
        repasswordTip: "两次输入密码不一致",
        repasswordTipColor:"red"
            });
        return false;
    }
    this.setData({
      repasswordTip: "两次输入密码一致",
      repasswordTipColor:"green"
          });
          return true;
  }
})