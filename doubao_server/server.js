const express = require("express");
const app = express();
app.use(express.static("public"));
app.use(express.json());

app.get("/api/chat", (req,res) =>{
    res.send("/api/chat接口正常");
});
app.post("/api/chat", async(req,res) =>{
    console.log("收到小程序消息:" + req.body.message);
    const response = await fetch("https://ark.cn-beijing.volces.com/api/v3/responses",{
        method:"POST",
        headers:{
            Authorization: "Bearer ark-d74f25cd-1d03-4958-8d0c-85b80447e42e-1087c",
            "Content-Type": "application/json"

        },
        body: JSON.stringify({
            model:"ep-20260518091055-9jlb9",
            input:[
                {
                    role:"user",
                    content:[
                        {
                            type:"input_text",
                            text:req.body.message
                        }
                    ]
                }
            ]
        })
    });

    const data = await response.json();
    console.log("火山返回:" + data);
    const messageItem = data.output.find((item) => item.type === "message");
    const reply = messageItem.content[0].text;
    res.json({
        reply: reply
    });
}); 

app.listen(3000,()=>{
    console.log("服务器启动成功");
    console.log("localhost:3000");
});