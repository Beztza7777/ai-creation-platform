// server/prompts.js
// 热门提示词模板库（Plan C）
// 精选高质量 Midjourney/SD 提示词，按分类整理
// 支持中英文混合模板，一键套用

const PROMPT_TEMPLATES = [
    // ==================== 人物 ====================
    {
        category: "人物",
        icon: "👤",
        prompts: [
            {
                label: "赛博朋克少女",
                text: "一位亚洲少女在霓虹灯闪烁的未来城市街道上，cyberpunk风格，粉色和蓝色霓虹灯，雨夜街道反射着灯光，湿发，半透明雨衣，电影感构图",
                negative: "丑陋的，畸形的，多余的肢体，模糊的脸，低画质",
                style: "cyberpunk"
            },
            {
                label: "汉服古风美女",
                text: "一位身穿红色汉服的中国古代美女，在樱花树下，花瓣飘落，柔和的自然光，精致的发饰，优雅的姿势，唯美画风",
                negative: "现代服装，丑陋，畸形，模糊，低画质",
                style: "general"
            },
            {
                label: "职业肖像照",
                text: "一位年轻职场女性的专业肖像照，自然窗光，浅景深，西装，自信微笑，干净的背景，商业摄影风格",
                negative: "畸形的面部，多余的四肢，低画质，卡通",
                style: "photorealistic"
            },
            {
                label: "奇幻精灵弓箭手",
                text: "一位精灵弓箭手在魔法森林中，尖耳朵，银色长发，绿色斗篷，手持发光弓箭，林间光束穿过树叶，魔幻氛围",
                negative: "现代物品，扭曲的身体，低画质，丑陋",
                style: "general"
            }
        ]
    },

    // ==================== 风景 ====================
    {
        category: "风景",
        icon: "🏞️",
        prompts: [
            {
                label: "日系动漫天空",
                text: "美丽的夏日天空，蓬松的白云，蓝色渐变天空，远处有山脉轮廓，电线杆和飞鸟剪影，新海诚动漫电影风格",
                negative: "人物，文字，低画质，模糊",
                style: "anime"
            },
            {
                label: "江南水乡",
                text: "中国江南水乡古镇，小桥流水人家，白墙黑瓦，乌篷船，清晨薄雾，水墨画风格，意境深远",
                negative: "现代建筑，汽车，英文标志，低画质",
                style: "ink"
            },
            {
                label: "热带海滩日落",
                text: "热带海滩的壮丽日落，金色和粉色云彩，棕榈树剪影，平静的海面倒映天空，专业摄影",
                negative: "人物，垃圾，低画质，过度曝光",
                style: "photorealistic"
            },
            {
                label: "赛博朋克城市",
                text: "未来赛博朋克城市天际线，巨型全息广告牌，飞行汽车尾灯拖影，紫色和橙色霓虹灯，雨夜街道反光，电影级构图",
                negative: "自然风景，乡村，白天，明亮的天空",
                style: "cyberpunk"
            }
        ]
    },

    // ==================== 动物 ====================
    {
        category: "动物",
        icon: "🐱",
        prompts: [
            {
                label: "戴眼镜的猫",
                text: "一只可爱的橘猫戴着圆框眼镜，坐在书桌上，旁边有一杯咖啡和一本书，温暖的室内灯光，柔焦背景",
                negative: "畸形的猫，多余的腿，丑陋，低画质",
                style: "general"
            },
            {
                label: "北极光下的狼",
                text: "一匹白狼站在雪山顶上，仰望极光，星空背景，月光照亮雪地，史诗级构图，野生动物摄影",
                negative: "人类，建筑，栅栏，低画质，模糊",
                style: "photorealistic"
            },
            {
                label: "柴犬漫画风",
                text: "一只微笑的柴犬在樱花树下奔跑，动漫风格，鲜艳色彩，花瓣飞舞，快乐的氛围",
                negative: "写实风格，恐怖的，低画质，扭曲",
                style: "anime"
            },
            {
                label: "龙与骑士",
                text: "一条巨大的龙盘旋在城堡上空，一名骑士站在塔楼上仰望，史诗奇幻画风，戏剧性光影，火焰和烟雾",
                negative: "现代物品，卡通风格，低画质，丑陋",
                style: "general"
            }
        ]
    },

    // ==================== 食物 ====================
    {
        category: "食物",
        icon: "🍜",
        prompts: [
            {
                label: "日式拉面",
                text: "一碗热气腾腾的日式豚骨拉面，溏心蛋，叉烧肉片，葱花，海苔，木质桌面，暖色调灯光，美食摄影",
                negative: "凌乱的桌面，低画质，模糊，暗淡",
                style: "photorealistic"
            },
            {
                label: "精致甜点",
                text: "一个精美的法式甜点，草莓慕斯蛋糕，金色装饰，白色盘子，下午茶场景，自然窗光，浅景深",
                negative: "融化的，凌乱的，低画质，塑料餐具",
                style: "photorealistic"
            },
            {
                label: "动漫便当",
                text: "一份可爱的日式便当，饭团做成小动物形状，彩色食材，动漫风格，温暖色彩，便当盒打开",
                negative: "写实风格，混乱的，低画质",
                style: "anime"
            }
        ]
    },

    // ==================== 抽象/艺术 ====================
    {
        category: "抽象艺术",
        icon: "🎨",
        prompts: [
            {
                label: "星月夜风格",
                text: "一幅梵高风格的星空下的城市夜景，旋转的星云笔触，厚涂油画质感，蓝色和黄色为主色调，表现主义",
                negative: "写实照片，线条画，低画质",
                style: "general"
            },
            {
                label: "水墨荷花",
                text: "中国传统水墨画的荷花，墨色浓淡变化，大片留白，写意笔法，蜻蜓停在花瓣上，禅意深远",
                negative: "彩色照片，油画风格，西方风格，文字",
                style: "ink"
            },
            {
                label: "赛博朋克抽象",
                text: "抽象的数字艺术，流动的数据流，霓虹几何形状，赛博空间，紫色和蓝绿色渐变，故障艺术效果",
                negative: "具象物体，人物，自然场景，低画质",
                style: "cyberpunk"
            },
            {
                label: "水彩花卉",
                text: "一束温柔的水彩花卉，粉色牡丹和白色满天星，色彩在纸上晕染开来，清新淡雅，艺术疗愈风",
                negative: "油画质感，厚重的色彩，模糊不清",
                style: "general"
            }
        ]
    }
];

/**
 * 获取所有提示词分类
 * @returns {Array} 分类列表（含提示词）
 */
function getPromptLibrary() {
    return PROMPT_TEMPLATES.map(cat => ({
        category: cat.category,
        icon: cat.icon,
        count: cat.prompts.length,
        prompts: cat.prompts.map(p => ({
            label: p.label,
            text: p.text,
            negative: p.negative,
            style: p.style
        }))
    }));
}

/**
 * 搜索提示词
 * @param {string} keyword - 搜索关键词
 * @returns {Array} 匹配的提示词列表
 */
function searchPrompts(keyword) {
    if (!keyword || !keyword.trim()) {
        return [];
    }
    const kw = keyword.trim().toLowerCase();
    const results = [];
    PROMPT_TEMPLATES.forEach(cat => {
        cat.prompts.forEach(p => {
            if (p.label.toLowerCase().includes(kw) ||
                p.text.toLowerCase().includes(kw) ||
                cat.category.toLowerCase().includes(kw)) {
                results.push({
                    category: cat.category,
                    icon: cat.icon,
                    label: p.label,
                    text: p.text,
                    negative: p.negative,
                    style: p.style
                });
            }
        });
    });
    return results;
}

module.exports = { getPromptLibrary, searchPrompts, PROMPT_TEMPLATES };
