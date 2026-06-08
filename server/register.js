const express = require("express");
const db = require("./db");
const router = express.Router();

router.get("/register",async(req,res) =>{
 const{username,password} = req.query;
});
