项目管理台账系统 PRD（最终开发版 V5.0 - 依据Excel精确定义）
文档版本	V5.0 (最终开发版)
修订日期	2025年8月21日
修订说明	最终锁定版：用户角色和权限模型沿用V4.0（Admin上帝权限 + User业务权限）。核心变更：严格按照用户提供的Excel截图，对所有数据字段进行精确的数据库映射和功能定义，消除所有模糊性。
1. 项目概述 (不变)
(同V4.0版本)
2. 用户角色与权限定义 (不变)
2.1 系统角色 (System Roles)
系统管理员 (Admin): 拥有系统的最高权限。可以查看、创建、修改、删除系统内的所有项目。
普通用户 (User): 部门内的所有项目参与者（包括部长和员工），权限由其在项目中的角色决定。
2.2 项目角色 (Project Roles)
项目经理 (Manager): 项目的“所有者”，对项目有完全的编辑、删除和授权权限。
项目参与者 (Participant): 任何在项目的“团队分工”或“市场人”字段中被指定的用户。他们可以查看项目，并编辑被授权的特定字段。
3. 核心功能与权限逻辑
全局权限：
Admin：可以对任何项目执行所有操作（增、删、改、查、授权）。
业务权限 (针对User角色)：
创建：任何User都可以创建新项目，创建者自动成为该项目的项目经理。
查看：User只能看到自己是项目经理或项目参与者的项目。
修改：
项目经理：可以修改自己负责项目的所有字段。
项目参与者：默认只能修改“本周工作及下周项目推动工作简报”字段。
删除：只有项目经理可以删除自己负责的项目。
授权：只有项目经理可以指定/修改项目中的各个“负责人”（市场人、技术方案支持等）。
4. 数据字典：从Excel到数据库的精确映射
这是本PRD的核心，所有开发都必须严格遵守此定义。
Excel分区	Excel字段名 (UI Label)	数据库字段名 (DB Field)	数据类型	备注/说明
(隐藏)	项目ID	id	INTEGER (PK)	系统唯一主键，自增。
项目基础信息	项目名称	project_name	VARCHAR(255)	
项目基础信息	金额 (万元)	amount	DECIMAL(12, 2)	
项目基础信息	项目状态	status	VARCHAR(50)	例如：Lv9, Lv2。
项目基础信息	里程碑事件	milestone_events	TEXT	存储长文本或JSON，用于记录多条事件。
项目基础信息	项目经理	manager_id	INTEGER (FK->users.id)	[权限关键字段]
项目基础信息	市场人	market_person_id	INTEGER (FK->users.id)	[参与者字段]
项目基础信息	本周工作及下周项目推动工作简报	work_report	TEXT	[协同者唯一可编辑字段]
项目支持简报	项目简介	briefing	TEXT	
项目支持简报	支持时间	support_date	DATE	日期格式，例如 2024-12-01
项目支持简报	项目归口	project_ownership	VARCHAR(100)	例如：设备销售
项目支持简报	优先级	priority	VARCHAR(20)	例如：高, 中, 低
团队分工	1.技术方案支持	tech_support_person_id	INTEGER (FK->users.id)	[参与者字段]
团队分工	2.招投标	bidding_person_id	INTEGER (FK->users.id)	[参与者字段]
团队分工	3.细化设计	design_person_id	INTEGER (FK->users.id)	[参与者字段]
经济测算	物料成本 (万元)	material_cost	DECIMAL(12, 2)	
经济测算	交付成本 (万元)	delivery_cost	DECIMAL(12, 2)	
经济测算	合同金额 (万元)	contract_amount	DECIMAL(12, 2)	
经济测算	毛利 (万元)	gross_profit	DECIMAL(12, 2)	前端/后端计算：(合同金额 - 交付成本)
经济测算	毛利率	gross_profit_rate	VARCHAR(20)	前端/后端计算：(毛利 / 合同金额) * 100 + '%'
5. 数据库模型设计 (最终锁定版)
5.1 users (用户表)
id (PK, INTEGER)
username (VARCHAR, UNIQUE)
password_hash (VARCHAR)
full_name (VARCHAR) - 用于在项目负责人字段中显示姓名
role (ENUM('Admin', 'User'))
5.2 projects (项目表) - [核心]
该表结构严格按照上述“数据字典”进行创建。 凡是指定为 FK->users.id 的字段，都应存储用户ID，并在前端显示时，通过关联查询显示用户的full_name。
5.3 关联表说明
为简化设计，并严格遵循Excel一对一的负责人模式，我们不再使用project_collaborators关联表。一个用户是否参与项目，取决于其ID是否出现在该项目记录的manager_id, market_person_id, tech_support_person_id, bidding_person_id, design_person_id等字段中。
6. 功能模块实现要点
6.1 新建/编辑项目表单
UI要求：前端表单的布局和字段，必须严格按照Excel截图的四个主要分区（项目基础信息、项目支持简报、团队分工、经济测算）进行设计，所见即所得。
负责人字段：所有负责人字段（项目经理、市场人、技术方案支持等）在UI上应为下拉选择框，数据源为系统中的所有用户列表。
Admin特权：Admin创建项目时，项目经理字段为可选；User创建时，该字段默认为自己且不可更改。
6.2 项目列表视图
默认列：列表默认显示的列应为“项目基础信息”分区的主要字段，如：项目名称, 金额, 项目状态, 项目经理, 市场人。
详情查看：点击项目名称可进入项目详情页，查看所有字段信息。
7. 后端API权限校验逻辑 (给后端工程师的重点提示)
对于任何项目操作接口（例如 PATCH /api/projects/{id}），权限校验逻辑如下：
code
Python
# 伪代码示例
def check_project_permission(current_user, project_id, requested_action):
    # 1. Admin拥有所有权限，直接放行
    if current_user.role == 'Admin':
        return True

    # ---- 以下为普通User的逻辑 ----
    project = get_project_by_id(project_id)

    # 检查是否为项目经理
    is_manager = (current_user.id == project.manager_id)

    # 检查是否为任何形式的参与者
    participant_ids = [
        project.manager_id,
        project.market_person_id,
        project.tech_support_person_id,
        project.bidding_person_id,
        project.design_person_id
    ]
    is_participant = (current_user.id in participant_ids)

    # 根据不同操作进行判断
    if requested_action in ['DELETE', 'MODIFY_PARTICIPANTS']:
        return is_manager # 只有经理可以删除和修改参与者

    if requested_action == 'MODIFY_FULL_PROJECT':
        return is_manager # 只有经理可以修改所有字段

    if requested_action == 'MODIFY_WORK_REPORT':
        return is_participant # 只要是参与者就可以修改工作简报

    if requested_action == 'VIEW_PROJECT':
        return is_participant # 只要是参与者就可以查看

    return False # 默认无权限
这份文档提供了从宏观权限到微观字段的全部定义，开发团队可以此为唯一依据进行工作，确保最终产品与您的设想完全一致。