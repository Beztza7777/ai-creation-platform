// db.js
const mysql = require("mysql2/promise");

const db = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "adny",
    database: "exam",
    port: 3306
});

module.exports = db;