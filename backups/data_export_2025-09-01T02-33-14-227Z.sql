-- 数据导出文件
-- 导出时间: 2025-09-01T02:33:14.227Z
-- 清理现有数据
DELETE FROM projects;
DELETE FROM users;

-- 用户数据
INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES ('cmesnqkgz0000jpbe2m4ncchq', 'admin@example.com', 'admin', 'Administrator', '$2b$12$8B9ytbXSjBtwWit9hteBXO6gGW.QhBvVxWspBiUZJUObCxkmVgjpC', 'ADMIN', '2025-08-26T14:44:46.500Z', '2025-08-26T14:44:46.500Z');
INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES ('cmesnqkt60002jpbew6w4zdhr', 'li.zhaohong@huatec.com', 'li.zhaohong', '李赵红', '$2b$12$8aDFxFXkLMLwXqwYH/KEDeW/QHuy4zrzJrL2KR5/xAyVAGF0aLO/C', 'USER', '2025-08-26T14:44:46.938Z', '2025-08-26T14:44:46.938Z');
INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES ('cmesnqkt70003jpbeyakdufnl', 'zhu.baitong@huatec.com', 'zhu.baitong', '朱百通', '$2b$12$8aDFxFXkLMLwXqwYH/KEDeW/QHuy4zrzJrL2KR5/xAyVAGF0aLO/C', 'USER', '2025-08-26T14:44:46.939Z', '2025-08-26T14:44:46.939Z');
INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES ('cmesnqkt70004jpbei4kwex49', 'wang.peng@huatec.com', 'wang.peng', '王鹏', '$2b$12$8aDFxFXkLMLwXqwYH/KEDeW/QHuy4zrzJrL2KR5/xAyVAGF0aLO/C', 'USER', '2025-08-26T14:44:46.940Z', '2025-08-26T14:44:46.940Z');
INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES ('cmesnqkt80005jpbeaa3qic9v', 'zhang.yanlong@huatec.com', 'zhang.yanlong', '张延龙', '$2b$12$8aDFxFXkLMLwXqwYH/KEDeW/QHuy4zrzJrL2KR5/xAyVAGF0aLO/C', 'USER', '2025-08-26T14:44:46.940Z', '2025-08-26T14:44:46.940Z');
INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES ('cmesnqkt90006jpbewqnvk0k4', 'zhang.pengbo@huatec.com', 'zhang.pengbo', '张蓬勃', '$2b$12$8aDFxFXkLMLwXqwYH/KEDeW/QHuy4zrzJrL2KR5/xAyVAGF0aLO/C', 'USER', '2025-08-26T14:44:46.941Z', '2025-08-26T14:44:46.941Z');
INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES ('cmetbcy4t0000fyb2cu6cxtks', 'xing.nan@huatec.com', 'xing.nan', '邢楠', '$2b$12$ZR43.T7URa4Z28kPdxuSTOCljGOccdoaN445ib2bCMJVZwDPZaSra', 'USER', '2025-08-27T01:46:01.806Z', '2025-08-27T01:46:01.806Z');
INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES ('cmetbdwn60001fyb26wqaswvc', 'liu.mingzhen@huatec.com', 'liu.mingzhen', '刘明震', '$2b$12$fVBrHI16Ai11pPKmOUPncuikNmGlEcEW0Byz/bM0iUPRqx4XsJzQu', 'USER', '2025-08-27T01:46:46.531Z', '2025-08-27T01:46:46.531Z');
INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES ('cmewgl24x0000s64hm8ljecmw', 'ma.shengye@huatec.com', 'ma.shengye', '马胜叶', '$2b$12$IuQ6dMkbTqf4.RgWaFkLneD0.5jiy00N3cfB6vTLBW7Pv1t3S2tfG', 'USER', '2025-08-29T06:35:36.849Z', '2025-08-29T06:35:36.849Z');

-- 项目数据
INSERT INTO projects (id, name, description, status, priority, "startDate", "endDate", "contractAmount", category, ownership, "ownerId", "projectManagerId", "createdAt", "updatedAt") VALUES ('cmeso8dka0002jp0tm3ef5zk3', '河南新乡工程学院', NULL, 'LV7', 'HIGH', NULL, NULL, 1300, 'ACTIVE', NULL, 'cmesnqkt60002jpbew6w4zdhr', 'cmesnqkt80005jpbeaa3qic9v', '2025-08-26T14:58:37.355Z', '2025-08-29T06:30:44.186Z');
INSERT INTO projects (id, name, description, status, priority, "startDate", "endDate", "contractAmount", category, ownership, "ownerId", "projectManagerId", "createdAt", "updatedAt") VALUES ('cmeso41hu0000jp0tw4wgpjxh', '东南大学-室内小型移动机器人', NULL, 'LV9', 'HIGH', NULL, NULL, 273.13, 'ACTIVE', NULL, 'cmesnqkt60002jpbew6w4zdhr', 'cmesnqkt60002jpbew6w4zdhr', '2025-08-26T14:55:15.091Z', '2025-08-29T06:31:48.745Z');
INSERT INTO projects (id, name, description, status, priority, "startDate", "endDate", "contractAmount", category, ownership, "ownerId", "projectManagerId", "createdAt", "updatedAt") VALUES ('cmexoi1cq0000jpl4nnrbhzn7', '职教中心垂类大模型项目-江苏电子职业技术学院垂类大模型项目', NULL, 'LV4', 'MEDIUM', NULL, NULL, NULL, 'KEY', NULL, 'cmesnqkgz0000jpbe2m4ncchq', 'cmesnqkt60002jpbew6w4zdhr', '2025-08-30T03:04:58.970Z', '2025-08-30T03:04:58.970Z');
