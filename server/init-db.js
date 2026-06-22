// server/init-db.js
const db = require("./db");

async function init() {
    try {
        // 用户表
        await db.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(30) NOT NULL UNIQUE,
                password VARCHAR(72) NOT NULL COMMENT 'bcrypt hash',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log("users 表创建成功");

        // 文案作品表
        await db.query(`
            CREATE TABLE IF NOT EXISTS copyworks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                style VARCHAR(50),
                prompt VARCHAR(500),
                content TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log("copyworks 表创建成功");

        // 图片作品表
        await db.query(`
            CREATE TABLE IF NOT EXISTS imageworks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                prompt VARCHAR(1000),
                negative_prompt VARCHAR(500),
                image_url VARCHAR(500),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log("imageworks 表创建成功");

        // 收藏表
        await db.query(`
            CREATE TABLE IF NOT EXISTS favorites (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                work_type ENUM('copy','image') NOT NULL,
                work_id INT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log("favorites 表创建成功");

        // AI 对话记录表
        await db.query(`
            CREATE TABLE IF NOT EXISTS conversations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                role ENUM('user','assistant') NOT NULL,
                content TEXT NOT NULL,
                conversation_id VARCHAR(50) NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log("conversations 表创建成功");

        console.log("所有表创建完毕");
        process.exit(0);
    } catch (err) {
        console.error("建表失败:", err);
        process.exit(1);
    }
}

init();
