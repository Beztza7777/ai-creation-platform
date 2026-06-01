const express = require("express");
const db = require("./db");
const router = express.Router();

router.get("/login", async (req, res) => {
    const { username, password } = req.query;

    const [row] = await db.query(
        "select username, password from users where username = ? and password = ?",
        [username, password]
    );

    if (row.length > 0) {
        res.json({
            success: true,
            message: "登录成功"
        });
    } else {
        res.json({
            success: false,
            message: "登录失败"
        });
    }
});

module.exports = router;