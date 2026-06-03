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
  },
  onShow: function(){
    // this.setData({
    //   background : background.image
    // });
  },
  register: function(){

  },
  usernameBlur: function(e){
    console.log(e.detail.value);
    let username = e.detail.value;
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
  }
})