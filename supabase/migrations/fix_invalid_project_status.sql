-- 修复无效的项目状态数据
-- 将所有无效的状态值更新为默认的LV2状态

UPDATE projects 
SET status = 'LV2' 
WHERE status NOT IN ('LV2', 'LV3', 'LV4', 'LV5', 'LV6', 'LV7', 'LV8', 'LV9');