const express = require("express");
const db = require("./db");
const router = express.Router();

router.get("/register",async(req,res) =>{
 const{username,password} = req.query;
    try{
        await db.query(
            "insert into users(username,password) values(?, ?)",
            [username, password]
        );
        res.json({
            success: true,
            message: "注册成功"
        });
    }catch(error){
        console.log(error);
        res.json({
            success:false,
            message:"注册失败"
        })

    }
});

module.exports = router
