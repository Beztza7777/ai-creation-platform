const mysql = require("mysql2/promise");

async function test(){
    const db = await mysql.createConnection({
        host:"127.0.0.1",
        port:3306,
        user:"root",
        password:"adny",
        database:"exam"
    });

    const [row] = await db.query("select * from users");
    console.log(row);
}
test();