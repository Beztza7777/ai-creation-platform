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

router.get("/checkUsername",async(req,res) =>{
    const { username } = req.query;
    const [row] = await db.query(
        "select username, password from users where username = ?",
        [username]
    );
    
    if (row.length > 0) {
        res.json({
            success: false,
            message: "用户名已经注册"
        });
    } else {
        res.json({
            success: true,
            message: "用户名可以注册"
        });
    }
});

module.exports = router
