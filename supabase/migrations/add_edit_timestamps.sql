-- 添加编辑时间戳字段到项目表
ALTER TABLE projects 
ADD COLUMN weeklyWorkLastEditedAt TIMESTAMP,
ADD COLUMN nextWeekPlanLastEditedAt TIMESTAMP;

-- 添加注释
COMMENT ON COLUMN projects.weeklyWorkLastEditedAt IS '本周工作最后编辑时间';
COMMENT ON COLUMN projects.nextWeekPlanLastEditedAt IS '下周工作计划最后编辑时间';