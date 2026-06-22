-- MySQL dump 10.13  Distrib 5.7.41, for Win64 (x86_64)
--
-- Host: localhost    Database: exam
-- ------------------------------------------------------
-- Server version	5.7.41-log

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `analysis_history`
--

DROP TABLE IF EXISTS `analysis_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `analysis_history` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `filename` varchar(255) NOT NULL COMMENT '上传的文件名',
  `file_size` bigint(20) DEFAULT '0' COMMENT '文件大小(字节)',
  `row_count` int(11) DEFAULT '0' COMMENT '数据行数',
  `col_count` int(11) DEFAULT '0' COMMENT '数据列数',
  `action` varchar(50) NOT NULL COMMENT '操作类型: upload/clean/filter/cluster/export',
  `details` text COMMENT '操作详情(JSON)',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `analysis_history_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COMMENT='分析历史记录';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `analysis_history`
--

LOCK TABLES `analysis_history` WRITE;
/*!40000 ALTER TABLE `analysis_history` DISABLE KEYS */;
INSERT INTO `analysis_history` VALUES (1,3,'data.csv',50,3,3,'upload',NULL,'2026-06-22 01:09:43'),(2,3,'test.csv',11,2,2,'upload',NULL,'2026-06-22 01:11:27'),(3,7,'sales.csv',248,10,4,'upload',NULL,'2026-06-22 01:17:01'),(4,8,'sales_data.csv',207,4,1,'upload',NULL,'2026-06-22 01:28:44'),(5,8,'sales_data.csv',248,10,4,'upload',NULL,'2026-06-22 01:28:54'),(6,8,'sales_data.csv',0,10,2,'cluster','{\"k\": 3, \"inertia\": 2.41}','2026-06-22 01:30:28'),(7,8,'sales.csv',248,10,4,'upload',NULL,'2026-06-22 01:33:36'),(8,8,'sales.csv',0,10,2,'cluster','{\"k\": 3, \"inertia\": 2.41}','2026-06-22 01:34:18'),(9,1,'test.csv',314,11,5,'upload',NULL,'2026-06-22 02:47:15'),(10,1,'test.csv',314,11,5,'upload',NULL,'2026-06-22 02:49:06'),(11,1,'clean.csv',267,9,5,'upload',NULL,'2026-06-22 02:50:34'),(12,1,'clean.csv',267,9,5,'upload',NULL,'2026-06-22 02:50:34');
/*!40000 ALTER TABLE `analysis_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `conversations`
--

DROP TABLE IF EXISTS `conversations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `conversations` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `role` enum('user','assistant') NOT NULL,
  `content` text NOT NULL,
  `conversation_id` varchar(50) NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `conversations_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `conversations`
--

LOCK TABLES `conversations` WRITE;
/*!40000 ALTER TABLE `conversations` DISABLE KEYS */;
INSERT INTO `conversations` VALUES (1,3,'user','һֻ�ɰ�����è���ڴ�̨�ϣ�����͸����������������','conv_1781659795487','2026-06-17 09:29:55'),(2,3,'assistant','һֻ�ɰ�����è���ڴ�̨�ϣ�����͸���������磬�·������������ڵ����顣���Ķ�ë��̨���¶�Ӱ����Ӱ����������۾���һ��ˮ���ľ��飬�ƺ���˼����ʲôԶ���Ĺ��¡���ʱ��һ����������紵����β�ͣ������������ŵĺ��⣬���Ķ��䶯��һ�£�ȴ��Ȼ���Ŵ��⣬���ĵؿ���������ķ羰','conv_1781659795487','2026-06-17 09:29:55'),(3,9,'user','你好，请介绍一下AI绘画技术','conv-1','2026-06-22 10:51:00'),(4,9,'assistant','AI绘画是利用深度学习模型（如Stable Diffusion、DALL-E等）生成图像的技术的简称。它通过文本描述（prompt）来控制生成图像的风格和内容。','conv-1','2026-06-22 10:51:00'),(5,9,'user','Stable Diffusion 有什么优势？','conv-1','2026-06-22 10:51:00'),(6,9,'assistant','Stable Diffusion 的主要优势包括：1. 开源免费，可本地部署；2. 对硬件要求相对较低；3. 拥有丰富的社区模型和LoRA插件；4. 图像质量和多样性优秀。','conv-1','2026-06-22 10:51:00');
/*!40000 ALTER TABLE `conversations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `copyworks`
--

DROP TABLE IF EXISTS `copyworks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `copyworks` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `style` varchar(50) DEFAULT NULL,
  `prompt` varchar(500) DEFAULT NULL,
  `content` text,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `copyworks_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `copyworks`
--

LOCK TABLES `copyworks` WRITE;
/*!40000 ALTER TABLE `copyworks` DISABLE KEYS */;
INSERT INTO `copyworks` VALUES (2,9,'广告文案','夏季新品上市推广','【夏日新品·焕新登场】\n\n这个夏天，让清凉与时尚同步！\n✨ 全新夏装系列现已上线\n🌊 轻薄面料，透气舒适\n🎨 多色可选，百搭随心\n\n限时优惠：满299减50\n\n#夏季新品 #时尚穿搭 #限时特惠','2026-06-22 11:16:47'),(3,9,'小红书文案','咖啡店探店分享','☕️ 藏在巷子里的宝藏咖啡店！\n\n周末偶然发现的一家小店，进门就被满满的日系风装饰吸引住了\n\n点了招牌桂花拿铁，第一口就被惊艳到了！桂花香和咖啡完美融合，丝滑不苦涩～\n\n老板超温柔，还送了手工小饼干\n\n人均：35r\n地址：中山路老巷子12号\n\n姐妹们冲！绝对不会踩雷！\n\n#咖啡探店 #周末去哪 #宝藏店铺 #咖啡控','2026-06-22 11:16:47');
/*!40000 ALTER TABLE `copyworks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `favorites`
--

DROP TABLE IF EXISTS `favorites`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `favorites` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `work_type` enum('copy','image') NOT NULL,
  `work_id` int(11) NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `favorites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `favorites`
--

LOCK TABLES `favorites` WRITE;
/*!40000 ALTER TABLE `favorites` DISABLE KEYS */;
INSERT INTO `favorites` VALUES (1,2,'image',52,'2026-06-22 09:31:30'),(4,9,'copy',2,'2026-06-22 11:16:58'),(5,9,'copy',3,'2026-06-22 11:16:58'),(6,9,'image',55,'2026-06-22 11:16:58'),(7,9,'image',56,'2026-06-22 11:16:58');
/*!40000 ALTER TABLE `favorites` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `imageworks`
--

DROP TABLE IF EXISTS `imageworks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `imageworks` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `prompt` varchar(1000) DEFAULT NULL,
  `negative_prompt` varchar(1000) DEFAULT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `imageworks_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=57 DEFAULT CHARSET=utf8mb4;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `imageworks`
--

LOCK TABLES `imageworks` WRITE;
/*!40000 ALTER TABLE `imageworks` DISABLE KEYS */;
INSERT INTO `imageworks` VALUES (1,3,'a cute dog, cartoon style','','/sd_images/ws_1781658720190_2f50eddc.png','2026-06-17 09:12:00'),(2,3,'a beautiful sunset','','/sd_images/ws_1781658905219_ee3c0c9b.png','2026-06-17 09:15:05'),(4,26,'dog','','/sd_images/ws_1781659248174_7d25d8ec.png','2026-06-17 09:20:48'),(7,3,'一只可爱的橘猫坐在窗台上，阳光透过窗户照在它身上，温暖的午后','','/sd_images/ws_1781659777410_0249c747.png','2026-06-17 09:29:37'),(9,26,'一只可爱的橘猫坐在窗台上，阳光透过窗户','','/sd_images/ws_1781659864902_610075b5.png','2026-06-17 09:31:04'),(15,11,'a cute cat sitting on a windowsill with sunlight','low quality, blurry, cartoon, painting, 3d render, anime, illustration, watermark, text, distorted, bad anatomy, extra legs, missing legs, ugly, deformed, extra fingers, mutated hands, bad hands, missing fingers, deformed face, extra limbs, people, person, messy, unnatural, disfigured, poorly drawn, bad proportions, duplicate, mutilated, out of frame, worst quality, jpeg artifacts, signature, username','/sd_images/ws_1781663134872_794b2290.png','2026-06-17 10:25:34'),(16,11,'a cute cat sitting on a windowsill with sunlight','low quality, blurry, cartoon, painting, 3d render, anime, illustration, watermark, text, distorted, bad anatomy, extra legs, missing legs, ugly, deformed, extra fingers, mutated hands, bad hands, missing fingers, deformed face, extra limbs, people, person, messy, unnatural, disfigured, poorly drawn, bad proportions, duplicate, mutilated, out of frame, worst quality, jpeg artifacts, signature, username','/sd_images/ws_1781663134877_15de4312.png','2026-06-17 10:25:34'),(17,11,'test cat','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature','/sd_images/ws_1781663308814_8bee20e8.png','2026-06-17 10:28:28'),(18,11,'һֻ�ɰ���è','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature, extra legs, missing legs, deformed face, extra limbs, bad eyes, bad ears, mutated paws, unnatural colors, messy fur, cartoonish, plastic, artificial, stiff pose, bad proportions','/sd_images/ws_1781663325299_68fe2a86.png','2026-06-17 10:28:45'),(19,11,'һֻ�ɰ���è','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature','/sd_images/ws_1781663414764_5d550280.png','2026-06-17 10:30:14'),(20,11,'a cat','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature, extra legs, missing legs, bad anatomy, deformed face, extra limbs, mutated paws, bad paws, missing tail, extra tail, unnatural pose, disfigured','/sd_images/ws_1781663581053_87d6ffe7.png','2026-06-17 10:33:01'),(21,11,'һֻè','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature, extra fingers, mutated hands, bad hands, missing fingers, deformed face, extra limbs, malformed, disfigured, gross, creepy','/sd_images/ws_1781663603445_a3ab19da.png','2026-06-17 10:33:23'),(22,11,'a cute cat','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature, extra legs, missing legs, deformed face, extra limbs, bad eyes, unnatural fur, messy','/sd_images/ws_1781663860319_3b4765eb.png','2026-06-17 10:37:40'),(30,11,'һֻ��è','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature','/sd_images/ws_1781666639441_62d3bbdd.png','2026-06-17 11:23:59'),(31,26,'狗','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature','/sd_images/ws_1781666826336_3228a2a5.png','2026-06-17 11:27:06'),(32,11,'һֻ��è���ڴ�̨�Ͽ���','','/sd_images/ws_1781666948475_4f9d077f.png','2026-06-17 11:29:08'),(33,11,'һֻ��è���ڴ�̨�Ͽ���','','/sd_images/ws_1781667027245_6bcfd6dd.png','2026-06-17 11:30:27'),(34,11,'һֻ��è���ڴ�̨�Ͽ���','','/sd_images/ws_1781667092340_8d483e44.png','2026-06-17 11:31:32'),(35,11,'һֻ��è���ڴ�̨�Ͽ���','','/sd_images/ws_1781667176889_2219f3a4.png','2026-06-17 11:32:56'),(40,11,'a cat','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature','/sd_images/ws_1781674169546_bb37f829.png','2026-06-17 13:29:29'),(41,11,'һֻè','low quality, blurry, photorealistic, 3d, realistic, ugly, watermark, text, signature, bad anatomy, extra legs, missing legs, deformed, malformed, disfigured, unnatural, poor proportions','/sd_images/ws_1781674210618_add1a0fe.png','2026-06-17 13:30:10'),(42,11,'a cat','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature','/sd_images/ws_1781674240925_af85f2b4.png','2026-06-17 13:30:40'),(43,11,'һֻè','','/sd_images/ws_1781674255936_fb585935.png','2026-06-17 13:30:55'),(44,11,'a cat','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature','/sd_images/ws_1781674336797_2d679efc.png','2026-06-17 13:32:16'),(45,11,'һֻè','','/sd_images/ws_1781674373377_f8d75f49.png','2026-06-17 13:32:53'),(46,11,'���ﵥ�ֱ�Ү�����ڴ�ⲻ�����µ���΢�ع⣬������ֳ�һ�ֿ����ƽӹ�У����Ǵӿڴ��ó��ֻ����һ�����ġ����ﴩ��С��ħ��װ�磬�������ֳ��Ⱥͽţ��ֻ�Ҫ���ֳ���ʵ�������㲿��ˮ��⻬��͸���ʸУ���Ƭ�Դ��˶�ģ������ŽŲ���������������ŵ�ȷ���ܿ����ŵף�����Ҫ���Ȼ� ����Ҫ�е���Ʒ���������Ի��ã��������Ͻ�������ԡ¶��','','/sd_images/ws_1781674469260_c06c4453.png','2026-06-17 13:34:29'),(48,1,'һֻ�ɰ�����è���ڴ�̨�Ͽ�Ϧ��','low quality, blurry, bad anatomy, distorted, ugly, watermark, text, signature, extra legs, missing legs, bad anatomy, extra limbs, deformed face, people, person, messy, unnatural, wrong proportions, bad eyes, bad ears','/sd_images/ws_1782091160493_9540f35a.png','2026-06-22 09:19:20'),(49,2,'一位亚洲少女在霓虹灯闪烁的未来城市街道上，cyberpunk风格，粉色和蓝色霓虹灯，雨夜街道反射着灯光，湿发，半透明雨衣，电影感构图','low quality, blurry, natural scenery, rural, vintage, medieval, daylight, bright, watermark, extra fingers, mutated hands, bad hands, missing fingers, deformed face, extra limbs, ugly, deformed, messy, overexposed, underexposed, grainy, noisy, cartoon, 3d, render, sketch, monochrome, sepia, plain background, simple background, static, dull, flat lighting, harsh shadows, distorted, unnatural pose, bad anatomy, disfigured, poorly drawn, mutation, cloned face, 丑陋的，畸形的，多余的肢体，模糊的脸，低画质','/sd_images/ws_1782091261026_05f76794.png','2026-06-22 09:21:01'),(50,2,'一匹白狼站在雪山顶上，仰望极光，星空背景，月光照亮雪地，史诗级构图，野生动物摄影','low quality, blurry, cartoon, painting, 3d render, anime, illustration, watermark, text, distorted, bad anatomy, extra legs, missing legs, ugly, deformed, people, person, human, city, buildings, trees, clouds, overexposed, underexposed, noise, grain, flat lighting, unnatural colors, unrealistic, amateur, snapshot, messy, cluttered, 人类，建筑，栅栏，低画质，模糊','/sd_images/ws_1782091293471_354071f5.png','2026-06-22 09:21:33'),(51,2,'一只微笑的柴犬在樱花树下奔跑，动漫风格，鲜艳色彩，花瓣飞舞，快乐的氛围','low quality, blurry, photorealistic, 3d, realistic, ugly, watermark, text, signature, bad anatomy, extra legs, missing legs, deformed face, extra limbs, distorted, disfigured, poorly drawn, bad proportions, extra limbs, cloned face, gross proportions, malformed limbs, missing arms, fused ears, bad ears, ugly ears, extra ears, bad paws, ugly paws, extra paws, messy, noisy, grainy, dark, oversaturated, undersaturated, dull, flat, boring, sad, gloomy, angry, scary, horror, realistic dog, photoreali','/sd_images/ws_1782091797090_bb761475.png','2026-06-22 09:29:57'),(52,2,'一位亚洲少女在霓虹灯闪烁的未来城市街道上，cyberpunk风格，粉色和蓝色霓虹灯，雨夜街道反射着灯光，湿发，半透明雨衣，电影感构图','','/sd_images/ws_1782091829163_6d54845c.png','2026-06-22 09:30:29'),(53,2,'一碗热气腾腾的日式豚骨拉面，溏心蛋，叉烧肉片，葱花，海苔，木质桌面，暖色调灯光，美食摄影','low quality, blurry, cartoon, painting, 3d render, anime, illustration, watermark, text, distorted, ugly, deformed, burnt, messy, people, person, extra fingers, bad anatomy, missing details, overexposed, underexposed, grainy, noisy, dark, cold lighting, plastic, fake food, 凌乱的桌面，低画质，模糊，暗淡','/sd_images/ws_1782092153079_c5b6d20a.png','2026-06-22 09:35:53'),(54,2,'一份可爱的日式便当，饭团做成小动物形状，彩色食材，动漫风格，温暖色彩，便当盒打开','low quality, blurry, photorealistic, 3d, realistic, ugly, watermark, text, signature, deformed, burnt, messy, bad anatomy, extra limbs, distorted, grainy, dark, cold colors, plain, boring, unappetizing, oversaturated, unnatural, cartoonish, flat, lifeless, poorly drawn, amateur, 写实风格，混乱的，低画质','/sd_images/ws_1782092241793_7200e7af.png','2026-06-22 09:37:21'),(55,9,'cyberpunk city at night, neon lights, rain','low quality, blurry','/images/sample-1.png','2026-06-22 10:51:00'),(56,9,'traditional Chinese ink wash painting, mountains','low quality, watermark','/images/sample-2.png','2026-06-22 10:51:00');
/*!40000 ALTER TABLE `imageworks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student`
--

DROP TABLE IF EXISTS `student`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `student` (
  `stu_id` varchar(30) NOT NULL,
  `stu_name` varchar(30) NOT NULL,
  `gender` varchar(30) DEFAULT NULL,
  `age` int(11) DEFAULT NULL,
  `college` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`stu_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student`
--

LOCK TABLES `student` WRITE;
/*!40000 ALTER TABLE `student` DISABLE KEYS */;
INSERT INTO `student` VALUES ('202302911000104','贾世豪','male',10,'计算机学院'),('202302911200104','贾世豪','male',20,'计算机学院');
/*!40000 ALTER TABLE `student` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL COMMENT 'werkzeug 哈希密码，非明文',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'testuser','scrypt:32768:8:1$DOeaLSMHCBA95a4H$6af94d7cdb979165759d22a2dbaae60bf9baf3dd6bdfcfc85ecbb7c9607f844d09d9786d05004352f4bc08572f7c294664e1b81a154218eec9157bc8c485b16f','2026-06-21 17:12:55'),(2,'123123a','$2b$10$KRouBwNPS6ZUMVb58NZo2efECbIGew4JCUbLVtppfQjv7Sekwbs9i','2026-06-22 00:31:13'),(3,'finaltest','scrypt:32768:8:1$TAvs4ZHciAFv3ifq$85be2c85c5de0f442acbb6c04c04b2c938229147b6d7ebdca7fdbf15c8e0c38085a77269d2b4522781512919c794368f137231a8fff1097ad2fb7ebf51eb1d30','2026-06-22 00:54:16'),(5,'adny','scrypt:32768:8:1$UCkd66mJ44jgLXwR$b9cda971247bcf0bae61b123584bc79a23718e95e0eafdcc3922e40d966aa3ca2e2760eff2ab2bfb283badc428eda1f8847a122467994c315f15cba80ae69e83','2026-06-22 00:55:43'),(7,'demo_user_pic','scrypt:32768:8:1$lll5CqLaa7Xt47CX$0f471306e0aadb65dfff5c5b3e78eafbe98a18ec3650677b0c15a3601623962e68c6d8ee43cd0295971f5b0b7fe74765e4bf5444459a423f3a2b0358eba9e5da','2026-06-22 01:17:00'),(8,'snap_user','scrypt:32768:8:1$Vq6io4xuRWVCDha2$4a2c0cd6a3ba79600b8e19f55583922b0376d3fa941eceddcf63e73ac46d328a67b6f16385d4def95e27b9eb6980fd09947f527cff0ef5712fa901b896f98952','2026-06-22 01:26:02'),(9,'thesistest','$2b$10$Fmdotbj/dGX7RPtmSTtzOu7C.kvZNly0axzumV7BJjtWwSE95Q9Ae','2026-06-22 02:46:21');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-06-22 12:48:11
