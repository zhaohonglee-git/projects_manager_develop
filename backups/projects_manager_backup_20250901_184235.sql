--
-- PostgreSQL database dump
--

\restrict Un8T8WbZ45bb84tUMfVq7HMvGJNBdDXDILTqvQ0QtHB6oVabJXbPE3JcfvMxdQv

-- Dumped from database version 15.14
-- Dumped by pg_dump version 15.14

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: Priority; Type: TYPE; Schema: public; Owner: username
--

CREATE TYPE public."Priority" AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'URGENT'
);


ALTER TYPE public."Priority" OWNER TO username;

--
-- Name: ProjectCategory; Type: TYPE; Schema: public; Owner: username
--

CREATE TYPE public."ProjectCategory" AS ENUM (
    'INACTIVE',
    'ACTIVE',
    'KEY',
    'CLOSED'
);


ALTER TYPE public."ProjectCategory" OWNER TO username;

--
-- Name: ProjectOwnership; Type: TYPE; Schema: public; Owner: username
--

CREATE TYPE public."ProjectOwnership" AS ENUM (
    'EQUIPMENT_SALES',
    'OPERATION',
    'INDUSTRY_SERVICE'
);


ALTER TYPE public."ProjectOwnership" OWNER TO username;

--
-- Name: ProjectStatus; Type: TYPE; Schema: public; Owner: username
--

CREATE TYPE public."ProjectStatus" AS ENUM (
    'LV1',
    'LV2',
    'LV3',
    'LV4',
    'LV5',
    'LV6',
    'LV7',
    'LV8',
    'LV9'
);


ALTER TYPE public."ProjectStatus" OWNER TO username;

--
-- Name: UserRole; Type: TYPE; Schema: public; Owner: username
--

CREATE TYPE public."UserRole" AS ENUM (
    'ADMIN',
    'USER'
);


ALTER TYPE public."UserRole" OWNER TO username;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: projects; Type: TABLE; Schema: public; Owner: username
--

CREATE TABLE public.projects (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    status public."ProjectStatus" DEFAULT 'LV2'::public."ProjectStatus" NOT NULL,
    priority public."Priority" DEFAULT 'MEDIUM'::public."Priority" NOT NULL,
    "startDate" timestamp(3) without time zone,
    "endDate" timestamp(3) without time zone,
    budget double precision,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "projectIntro" text,
    "supportTime" text,
    "projectOwnership" public."ProjectOwnership",
    "projectManagerId" text,
    "marketStaff" text,
    "contractAmount" double precision,
    "materialCost" double precision,
    "deliveryCost" double precision,
    "grossProfit" double precision,
    "grossProfitRate" double precision,
    milestones jsonb,
    "weeklyWork" text,
    "nextWeekPlan" text,
    "weeklyWorkLastEditedAt" timestamp(3) without time zone,
    "nextWeekPlanLastEditedAt" timestamp(3) without time zone,
    "firstStageTeam" jsonb,
    "secondStageTeam" jsonb,
    "thirdStageTeam" jsonb,
    category public."ProjectCategory" DEFAULT 'ACTIVE'::public."ProjectCategory" NOT NULL,
    "ownerId" text NOT NULL
);


ALTER TABLE public.projects OWNER TO username;

--
-- Name: users; Type: TABLE; Schema: public; Owner: username
--

CREATE TABLE public.users (
    id text NOT NULL,
    email text NOT NULL,
    username text NOT NULL,
    name text,
    avatar text,
    password text NOT NULL,
    role public."UserRole" DEFAULT 'USER'::public."UserRole" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.users OWNER TO username;

--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: username
--

COPY public.projects (id, name, description, status, priority, "startDate", "endDate", budget, "createdAt", "updatedAt", "projectIntro", "supportTime", "projectOwnership", "projectManagerId", "marketStaff", "contractAmount", "materialCost", "deliveryCost", "grossProfit", "grossProfitRate", milestones, "weeklyWork", "nextWeekPlan", "weeklyWorkLastEditedAt", "nextWeekPlanLastEditedAt", "firstStageTeam", "secondStageTeam", "thirdStageTeam", category, "ownerId") FROM stdin;
cmewk3knu0004o307nau9o1w4	金华职业技术大学	\N	LV3	MEDIUM	\N	\N	400	2025-08-29 08:13:59.514	2025-08-29 08:13:59.514	1、校方资金来源：设备更新的资金，二级学院技术负责人负责上报，目前上报了空地协同机器人智能巡检（无人机+室内多种类智能机器人）相关建设内容，总计404万	\N	EQUIPMENT_SALES	cmewhbjtu0002l77qgr8t9vm3	周年琴	\N	\N	\N	\N	\N	"1、校方资金来源：设备更新的资金，二级学院技术负责人负责上报，目前上报了空地协同机器人智能巡检（无人机+室内多种类智能机器人）相关建设内容，总计404万"	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtu0002l77qgr8t9vm3
cmewlna1i000io307va0kh7um	安康职业技术学院	\N	LV2	MEDIUM	\N	\N	390	2025-08-29 08:57:18.486	2025-08-29 08:58:18.487	1、2025年4月18日，崔想提供项目参数，需要咱们配置对应产品，争取相关项目合作机会。\n2、2025年4月20日，发现项目已经挂标。项目终止。	\N	\N	cmewjysno0002o307275pbx7f	崔想	\N	\N	\N	\N	\N	"1、2025年4月18日，崔想提供项目参数，需要咱们配置对应产品，争取相关项目合作机会。\\n2、2025年4月20日，发现项目已经挂标。项目终止。"	\N	\N	\N	\N	[]	[]	[]	INACTIVE	cmewjysno0002o307275pbx7f
cmewk5gak0005o307lzikj4cd	河南新乡工程学院	\N	LV6	HIGH	\N	\N	1000	2025-08-29 08:15:27.164	2025-08-29 08:46:38.465	勇总介绍商机，新乡工程学院，对方校长刚刚到岗，需要系统性规划学校总体发展、机电学院如何定位、特色化发展等。\n学校计划于2028年通过本科评估，故提前谋划准备。	\N	EQUIPMENT_SALES	cmewk6cbw0006o3078gqfvxsz	贾永安	\N	\N	\N	\N	\N	"1、2025年5月10日，接待校方领导来我司交流。\\n2、2025年5月14日，将第二轮汇报PPT发至校方领导，待校方领导反馈意见。\\n3、2025年5月22日，校长针对二轮PPT内容进行细节修改（四大产业、增加实训室、增加电子信息相关产业生产线）。\\n4、2025年6月11日，校方董事、校长等一行人提出需求，要求参观南京埃斯顿、上海发那科等，进行调研。预计参观时间为6月17日、18日。\\n5、2025年6月17日、18日，带领学校董事、校长等一行进行南京埃斯顿、上海发那科参观。后勇总要求，出一版方案，要求1000万+，配套仿真、软件等，利润率高一些。\\n6、2025年7月3日，按照会议要求，邮件发贾永安方案，总计包含：工业机器人基础实验室、工业机器人工艺应用实验室、数字孪生与虚拟调试实验室 、数字化管理及运维实验室、智能制造数字化柔性生产线实训平台，总计5大实训室建设及配套工具、装修环境等建设，总计金额为：923万（不含环境及电脑），环境及电脑等预估90-120万左右\\n7、2025年7月15日，与市场同事贾永安一行前往学校拜访学校机电学院副院长廖院长，核心骨干老师：赵、王。对方于2028年计划本科评估，预计在2025年9月份搬迁至新楼，实训装备用于本科评估，会整体搬迁至新大楼一层。\\n8、2025年7月23日，平面布局图与二级学院沟通，学校对平面布局未提异议；2025年7月25日，提供三维渲染图。\\n9、2025年8月8日，廖院长与市场同事贾永安沟通，需要我司提交正式版的方案，其中原定由学校找另外厂家的2个实验室（机器视觉、运控）也由我司提供方案。廖院透露，本年度预算300万左右，总预算1000万左右，现在过会确定总体方案，讨论本年落地内容及下一年度预算事宜；\\n10、2025年8月21日，与二级学院廖院及骨干老师一同线上对方案进行系统性评审和梳理，根据院校要求进行修改和微调，约定8月底，校方出差进行实际项目走访和交流；（转交邢楠进行支持）\\n11、2025年8月27、28日，陪同客户参观东南大学未来技术学院、南京工程学院、埃斯顿厂区、南京信息职业技术学院、苏州大学应用技术学院。现场结合新乡方案做对比讲解。接下来要出具体的配置清单和报价，并修改方案（原方案在建设内容的描述上还是不够清晰，并且参观后高院、廖院有一些新的需求，如毛笔字、激光焊接、咖啡机、人形机器人、机器人拆装展示墙）下周把修改好的方案、配置清单发给高院、廖院。把项目推动到校会。"	陪同客户参观，东南大学未来技术学院、南京工程学院、埃斯顿厂区、南京信息职业技术学院、苏州大学应用技术学院。现场结合新乡方案做对比讲解。	出具体的配置清单和报价，并修改方案	2025-08-29 08:46:14.832	2025-08-29 08:46:30.546	[{"userId": "cmewhbjtu0002l77qgr8t9vm3", "responsibilities": "售前方案，客户交流"}, {"userId": "cmewk6cbw0006o3078gqfvxsz", "responsibilities": "售前方案， 客户引导，客户交流"}]	[]	[]	ACTIVE	cmewhbjtu0002l77qgr8t9vm3
cmewlsaxe000jo307zxllrqao	东莞理工学院	\N	LV2	MEDIUM	\N	\N	300	2025-08-29 09:01:12.915	2025-08-29 09:07:13.926	学校公办本科，二级院是卓越工程师学院。\n1、2025年4月29日，了解校方需求，需要提供FANUC相关设备，有用支持校方的FANUC挂牌认证。\n2.2025年6月20增建硬科技创新创业班。项目金额100万左右\n3.6月25日项目负责人变更为杨俊超	\N	\N	cmewk6cbw0006o3078gqfvxsz	李露	\N	\N	\N	\N	\N	"学校公办本科，二级院是卓越工程师学院。\\n1、2025年4月29日，了解校方需求，需要提供FANUC相关设备，有用支持校方的FANUC挂牌认证。\\n2.2025年6月20增建硬科技创新创业班。项目金额100万左右\\n3.6月25日项目负责人变更为杨俊超"	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewjysno0002o307275pbx7f
cmewl33nz000co307i1cwzh24	芜湖航空	\N	LV2	LOW	\N	\N	800	2025-08-29 08:41:37.103	2025-08-29 08:56:02.451	教育投入项目，智能制造设备金额800万（利润率按照设备销售配置设备），我司全投。整体项目进度属于前期阶段；\n目前没有运营负责人，资金回收方式，3个专业，每年200人/年，7届9年。	\N	OPERATION	cmewjysno0002o307275pbx7f	侯朝海	\N	\N	\N	\N	\N	"1、2025年3月1日输出总价500万的配置清单，交王志恒。\\n2、2025年3月17日该项目负责人由王志恒变更为侯朝海，项目金额变为800万。\\n3、2025年3月18日根据需求提供已有落地项目方案一份（潍坊学院项目）\\n4、2025年3月28日 输出配置清单。项目资料发出去后，暂无后续消息反馈。"	\N	\N	\N	\N	[]	[]	[]	INACTIVE	cmewjysno0002o307275pbx7f
cmewm2yvq000mo307csjm7yvp	广西贵港工业学院	\N	LV6	MEDIUM	\N	\N	700	2025-08-29 09:09:30.518	2025-08-29 09:09:43.928	广西贵港工业学院，民办本科，贵港工学院目前处于筹建阶段，尚未完全获得教育部审批通过。\n我们与校方的合作目标\n短期（第一阶段）：通过华晟提供的师资团队“挂靠”贵港工学院，一方面解决高评委评估对专任教师数量与资质要求，另一方面完善专业教学方案与初步建设。\n长期（第二阶段）：待学校获批、具备正式招生资质后，由华晟进一步投入产业学院建设（实训设备、师资团队、专业群建设综合解决方案）。\n学校已经采购亚龙若干设备，目前学校有一版设备采购参数表，我们把学校已有设备参数进行替换。现在已经完成PPT输出，替换后的配置清单。	\N	\N	cmewjysno0002o307275pbx7f	李俊杰	\N	\N	\N	\N	\N	"1. 2025年6月23，广西贵港工学院目前处于筹建阶段，尚未完全获得教育部审批通过。\\n智能制造工程、机器人工程两个专业有设备采购需求\\n2.2025年6月27，输出完成PPT方案，配置清单。本周去广西，下周一参与校方沟通。\\n3.2025年7月2，周三的汇报，得到了校方的认可。\\n4.2025年7月15，项目做了两个不同毛利率（35% 和 40%）的配置方案，最终李俊杰选择了毛利率 40% 的配置。\\n5.7月16日于部长，询价金工实训室设备价格是310万。学院原有预算约200万。\\n6.7月24日，提供配置清单，取消金工实训室部分，增加教学附件内容，总报价716.6万元，毛利润265.77万元，毛利率37.09%\\n7.7月29-30两天，朱部长，李赵红两位参与接待贵港学校领导。下一步需要考虑二级院老师是否有新的需求，另一方面也要策划招投标策略。\\n8.8月4日启动招投标流程，延龙整体负责招投部分。\\n9.8月6日项目采购内容调整，取消“教学辅助件”内容，调整后项目总金额677万，毛利润约262万，毛利率38.7%，相较于之前版本毛利润降低3.8万。\\n10.8月22日，经过一周的现场办公，相关材料已经基本通过。学校会在下周组织校内过会。"	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewjysno0002o307275pbx7f
cmewl00zk000bo3076ir8ysqt	广州私立华联	\N	LV2	MEDIUM	\N	\N	310	2025-08-29 08:39:13.664	2025-08-29 09:06:23.692	FANUC轻产业学院，总计预算311万左右，智能制造产品占150万。\n预计调整到200万	\N	\N	cmewk6cbw0006o3078gqfvxsz	李露	\N	\N	\N	\N	\N	"1、2025年2月15日，提供设备清单，方案，分项报价。\\n2、2025年3月6日，李露去广州现场与校方交流讨论。\\n3、2025年3月21日，项目类型调整为专业共建。资金回收是学费方式。\\n4、2025年5月19日，李露再次与校方交流，院校主任校长准备把方案提交到董事会。\\n5、6月25日项目负责人变更为杨俊超"	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewjysno0002o307275pbx7f
cmewm8ssa000oo307e4z6kacd	泰州职业技术学院	\N	LV2	LOW	\N	\N	300	2025-08-29 09:14:02.554	2025-08-29 09:20:26.667	1，7月16日，张重提供需求，需要为学校提供一份埃斯顿实训基地建设清单。总预算 500 万元，学校投 300 万、我司投 200 万，	\N	EQUIPMENT_SALES	cmewjysno0002o307275pbx7f	张重	\N	\N	\N	\N	\N	"1.2025年7月16日，张重提供需求，需要为学校提供一份埃斯顿实训基地建设清单。"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewjysno0002o307275pbx7f
cmewmux2w000zo307c06m1mr1	山东X高校－工业互联网项目	\N	LV2	LOW	\N	\N	\N	2025-08-29 09:31:14.552	2025-08-29 09:31:14.552	目前受限于项目中间人的个人情况，暂未规划金额，后续确认后进行补充说明；	\N	EQUIPMENT_SALES	cmewhbju40006l77q9qucwih9	尹延波	\N	\N	\N	\N	\N	"1、2025年3月14日，目前由于前期中间人消息未明确；等待市场人员确认项目详细信息；\\n2、2025年3月28日，受限于市场情况目前项目终止；"	无	无	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmewmlqsh000ro30739hsbvlk	北京电子科技职业学院	\N	LV2	LOW	\N	\N	\N	2025-08-29 09:24:06.497	2025-08-29 09:24:06.497	校方想要对之前采购的工业互联网实施与运维平台进行升级；暂未规划具体金额；目前评估暂无升级可行性。	\N	\N	cmewhbju40006l77q9qucwih9	王道磊	\N	\N	\N	\N	\N	"1、2025年3月4日二级学院院长、书记、骨干教师来我司参观交流；"	1、无；	1、无；	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmf0sfwak0001ql07y06ffi8p	测试项目	这是一个测试项目	LV1	MEDIUM	\N	\N	\N	2025-09-01 07:18:36.092	2025-09-01 07:18:36.092	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmf0sflc00000ql0719hu8ift
cmf0y15820004ql07zjxwx30x	nginx配置修复验证项目	验证nginx配置修复后API连接正常工作	LV1	HIGH	\N	\N	\N	2025-09-01 09:55:05.522	2025-09-01 09:55:05.522	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbinj0000l77quksk2sa5
cmewk1zpj0003o307u6q2l6q0	东南大学具身智能机器人	\N	LV3	HIGH	\N	\N	800	2025-08-29 08:12:45.703	2025-08-29 08:22:57.699	埃斯顿牵引，东南大学未来技术学院，具身智能机器人科研项目，预算900万左右，资金来源为埃斯顿基金会。\n项目中包含代采购、系统集成量大部分，其中代采购的内容为流水性质（留出税点），系统集成项目以埃斯顿为主。	\N	EQUIPMENT_SALES	cmewhbjtu0002l77qgr8t9vm3	唐碧晶	\N	\N	\N	\N	\N	"1、2025年6月11日，出差至南京埃斯顿沟通该项目配置、预算、部分核心产品参数等事宜\\n2、2025年6月20日，整理汇总所有产品参数、报价等，截止目前总计销售金额为1100万左右，其中包含埃斯顿技术后增加的一些多传感、执行、测绘、轮式协作机器人等核心产品，故较第一版配置有所增加；\\n3、2025年6月27日，提交第一批采购申请（人形机器人、动捕系统）进行项目锁定，第一批采购131.2万，首付20%，产研代市场体系提备货申请流程完毕；\\n4、2025年7月2日，与埃斯顿崔恒洋沟通，部分产品需要重新选型报价；\\n5、1、2025年8月8日，经过埃斯顿秦总反馈，已经将初步的建设内容表格交给东大未院，未院基本确认了建设内容，埃斯顿经营会对建设内容稍作微调，调低一些建设内容（减少4套单臂具身智能机器人，新增埃斯顿医疗机器人、脑机、一些耗材辅件等）"	\N	\N	\N	\N	[{"userId": "cmewhbjtu0002l77qgr8t9vm3", "responsibilities": "售前方案，客户交流"}]	[]	[]	ACTIVE	cmewhbjtu0002l77qgr8t9vm3
cmewkhjvm0007o307hrdm04d5	安徽机电	\N	LV3	HIGH	\N	\N	\N	2025-08-29 08:24:51.682	2025-08-29 08:24:51.682	该院校申报我司职教中心项目，经交流后，对方表示会建大模型相关内容，对于埃斯顿方案，对方有深入合作的伙伴：埃夫特，本次不予考虑更换。	\N	EQUIPMENT_SALES	cmewhbjtu0002l77qgr8t9vm3	王道磊	\N	\N	\N	\N	\N	"1、2025年7月8日，到校拜访，交流埃斯顿技术中心方案，对方表示已经与埃夫特深入合作，本次不予考虑，但后续可以加强交流；"	\N	\N	\N	\N	\N	\N	\N	KEY	cmewhbjtu0002l77qgr8t9vm3
cmewl850c000fo307a9gn2j3k	广安理工	\N	LV3	LOW	\N	\N	893.6	2025-08-29 08:45:32.124	2025-08-29 08:45:32.124	埃斯顿给到我司，院校为筹备成立的本科院校，拟采购机器人相关实训设备，但已经拟定好招标参数，我司配合埃斯顿完成招标参数中控标项梳理，核心机器人参数优化，能够让埃斯顿机器人可以满足招标需求	\N	EQUIPMENT_SALES	cmewhbjtu0002l77qgr8t9vm3	崔想	\N	\N	\N	\N	\N	"1、2025年4月1日，将产品成本、报价初步核算完毕，发送至市场同事。成本约1050万，对外报价约1900万左右。\\n2、2025年4月10日，经过多伦沟通，校方让我司报价其中三款产品，但经过梳理沟通后，三款产品的挂网参数不能修改。\\n3、2025年4月22日，埃斯顿反馈目前无法修改挂网参数，综合评估客情关系及挂网中参数的描述，与市场沟通交流后决定不再跟进该项目。"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtu0002l77qgr8t9vm3
cmewkkyps0008o3072mo8lywj	济宁汽车工程职业学院	\N	LV2	MEDIUM	\N	\N	450	2025-08-29 08:27:30.881	2025-08-29 08:47:42.273	济宁汽车工程职业学院是山东省民办全日制非营利性普通高等职业专科学校。21年申报，25年4月批准公式，今年第一届招生，设备采购走直采，学校准备9月份采购设备。	\N	\N	cmewjxpun0001o307u3cm9rey	周年琴	\N	\N	\N	\N	\N	"8月27日市场周年琴与学院进行沟通交流"	整理新能源后市场基地建设方案和设备配置清单	绘制学校场地设备布局平面图	2025-08-29 08:47:15.682	2025-08-29 08:47:39.635	[{"userId": "cmewjxpun0001o307u3cm9rey", "responsibilities": "支持项目工作"}]	[]	[]	ACTIVE	cmewjxpun0001o307u3cm9rey
cmewkol170009o30784xm74wn	武汉船舶	\N	LV6	LOW	\N	\N	180	2025-08-29 08:30:19.771	2025-08-29 08:50:04.593	2025项目，资金来源设备以旧换新。项目总金额253万，含有其他厂家设备，智能制造产品占比180万。2025年3月12日，贾永安反馈，项目已经学校通过了，等待资金。2025年4月中旬，项目获得湖北省发改委批复。	\N	EQUIPMENT_SALES	cmewjysno0002o307275pbx7f	贾永安	\N	\N	\N	\N	\N	"1、2024年12月30日，提供该项目申报资料。\\n2、2025年2月21，调整申报资料，增加70多万其他厂家设备。\\n3、2025年3月12日，贾永安反馈，项目已经学校通过了，等待资金。\\n4、2025年4月中旬，项目获得湖北省发改委批复。"	121	2	2025-08-29 08:49:58.654	2025-08-29 08:50:00.998	\N	\N	\N	INACTIVE	cmewjysno0002o307275pbx7f
cmewl526y000do30717v2sa0w	聊城阳谷县职业中专	\N	LV2	LOW	\N	\N	\N	2025-08-29 08:43:08.506	2025-08-29 08:43:08.506	有欧帝科技牵引项目，初步提交了智能制造相关设备方案，欧帝科技约我司配合其与主管教学的副校长沟通交流	\N	EQUIPMENT_SALES	cmewhbjtu0002l77qgr8t9vm3	崔想	\N	\N	\N	\N	\N	"1、2025年3月中旬，欧帝科技约我司配合其出差至学校与主管教学的副校长沟通交流方案，具体拜访日程待定；"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtu0002l77qgr8t9vm3
cmewl6d6u000eo307a1e9ju4x	齐齐哈尔理工职业学院	\N	LV3	LOW	\N	\N	81	2025-08-29 08:44:09.414	2025-08-29 08:44:09.414	ABB机器人基础教学工作站、配套仿真软件、配套41台电脑多媒体等，海尔集团作为总包方	\N	EQUIPMENT_SALES	cmewhbjtu0002l77qgr8t9vm3	崔想	\N	\N	\N	\N	\N	"1、2024年11月8日，与校方老师白龙进行对接，线上讲解方案、配置等，对方对于方案无意义，等待项目资金到位，目前无技术交流需求。"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtu0002l77qgr8t9vm3
cmewlkfwk000go3077ltegy8t	鄂尔多斯职业学院	\N	LV2	LOW	\N	\N	4000	2025-08-29 08:55:06.116	2025-08-29 08:55:06.116	整体项目分为ICT和智能制造的实训室建设，也可能会有课程建设。预计4000万。	\N	\N	cmewjysno0002o307275pbx7f	苑艺	\N	\N	\N	\N	\N	"1、2025年4月18日，ICT苑艺牵头项目，学校的目标就是争取建设AI教育标杆校。我输出一版初期方案，ICT部门合并一起提交学校。\\n2、2025年4月25日，暂无信息反馈。"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewjysno0002o307275pbx7f
cmewluyu8000ko307p43i4k4x	新疆建设职业技术学院	\N	LV2	LOW	\N	\N	300	2025-08-29 09:03:17.216	2025-08-29 09:03:17.216	1. 王辉的工业互联网实训室、智能控制实训室两个方案，总价300万。支持学校建设新专业。	\N	\N	cmewjysno0002o307275pbx7f	王辉	\N	\N	\N	\N	\N	"1. 王辉的工业互联网实训室、智能控制实训室两个方案，总价300万。支持学校建设新专业。"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewjysno0002o307275pbx7f
cmewlvswc000lo307svuus8fw	山东菏泽职业技术学院	\N	LV2	MEDIUM	\N	\N	100	2025-08-29 09:03:56.172	2025-08-29 09:04:09.106	1，2025年6月20王道磊提供需求，山东菏泽职业技术学院汽车专业实训室建设方案。视觉应用方向。	\N	\N	cmewjysno0002o307275pbx7f	王道磊	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	[]	[]	[]	INACTIVE	cmewjysno0002o307275pbx7f
cmewmykxw0011o307j07iqgv4	湛江科技学院	\N	LV2	MEDIUM	\N	\N	408	2025-08-29 09:34:05.444	2025-08-29 09:36:30.243	运营项目（学校之前购买过我们设备，并有成立运营项目团队，项目经理宋如广牵引的，包括智能制造和ICT两部分），2024.7开始经过多次沟通，最终年底提报了1291. 2万的设备配置清单及参数方案；从宋如广处了解学校投2000万左右，我们投600万（包括智能制造和ICT两部分，具体怎么分未定）；预计2025.7交付，3月底要确定配置报价，智能智造部分去年已确定一版，今年再次核算成本大约830万（与之前差不多）;学校因资金不足，先采购工业机器人部分，总报价在408万；\n1、2024.12张伟总和驻校项目经理宋如广跟学校沟通，确定了一版1291.2万的配置报价及参数清单；\n2、2025.2与ICT一起给学校提供智能智造部分PPT建设方案，并再次做了物料成本核算大约830万（与之前张伟总的差不多）；\n3、4.11宋如广反馈：机算机方案算过了初审，这两周会推动教务处和校领导过审；\n4、4.19晚上内部开会讨论，五一前再与ICT一起整理出新一版给校领导过会PPT方案；\n5、4.29内部沟通，4.30再次输出第2版方案；\n6、5.6讨论后更新第3版；5.7补充修改第4版；5.8根据余总意见再修订第5版；5.9再输出一版定稿；\n7、5.12上午又整理完一稿，让ICT刘鹏毅再给苑艺和余文千总看下，最终定稿；5.13再次讨论，宋如广反馈我们设备清单学校请海洋大学专业人员非正式（正式就是需要肯定通过了）评估下，对我司人工智能实训室认为价格偏高，不实用；其他实训室选择性偏狭隘，通用性不强；所以学校让分院自己也做个设计，然后和我们一块讨论共同选择；目前不涉及智能制造；要安排专人一直跟进，并及时解决问题；\n8、5.26宋如广反馈给校领导汇报改到6月第二周；\n9、6.10跟生产和交付再次核对配套产品参数；6.11与刘明震和张蓬勃再次核对参数并给到项目负责人宋如广；\n10、6.16学校过会，会后反馈：要开论证会，提出为什么要用法那科，不用国产的等问题准备；6.20按宋如广反馈三方比价低价中，要设备最低成本需求，再次对成本审核；\n11、6.23配合设计出场地平面图，发给学校后，根据吴主任反馈重新改；6.24重新核算成本，包括物料、生产和税点，已给到苑艺；\n12、6.30-7.3跟进项目平面图纸设计规划，后交明震跟进，确定后再出效果图；宋如广反馈最终345万，本周跟进出效果图；\n13、7.17学校新提出更换配件及进场所需条件进行评估和解答，组织明震、蓬勃和生产俊文一起讨论出一版意见稿；7.18发给客户；\n14、7.24客户反馈问题，发了个“关于智能制造工程学院工业机器人综合实训室项目建设的工作函”，还有附件，提出了多项定制要求，还想看下我们采购设备已有客户使用情况；7.25下午两点线上解答，会后跟宋如广沟通，没法全部满足，让选合理的发需求邮件再进行评估；具宋说该项目梁总意思要等着跟ICT一起签约；\n15、7.29提供配套产品的图片、实验指导书等；7.30提供设备的视频；\n16、8.7晚上配合宋如广给外包定制厂商技术沟通；	\N	\N	cmewhbjtz0004l77q8bes7332	宋如广	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmf0gj2xh001no307h5pffl0i	龙岩学院	\N	LV2	LOW	\N	\N	\N	2025-09-01 01:45:09.269	2025-09-01 01:45:09.269	校方有采购关于工程基础实训设备、虚拟仿真实训设备、自动化生产线设备、智能检测与控制设备、增材制造与快速成型设备、大数据与云平台设备、机器人集成应用设备的初步构想，具体采购情况后持续跟进；\n学校的资金来源：超长期国债（政府长期国债）和设备贷款（原来的设备换代）；	\N	EQUIPMENT_SALES	cmewhbju40006l77q9qucwih9	兰文勇	\N	\N	\N	\N	\N	"1、2025年3月24日，针对校方提出的需求，进行初步评估；\\n2、2025年4月11日，市场人员反馈去年设备申报没有通过，今年继续进行申报，目前客户主要对产线教学比较感兴趣；想要结合当地产业链针对产线进行资金的申报工作；\\n3、2025年4月10日，输出产品介绍文件；"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmewmgsi4000po307g165hwn1	阜阳师范	\N	LV2	MEDIUM	\N	\N	1200	2025-08-29 09:20:15.436	2025-08-29 09:27:35.375	阜阳师范项目，类型是设备投入，智能制造部分设备是3D视觉智能应用平台一套，\n8月1日，支持ICT喇亚婷提供产品成品。	\N	EQUIPMENT_SALES	cmewjysno0002o307275pbx7f	王祝	\N	\N	\N	\N	\N	"1.2025年8月12日，华晟至信，王玉伟的项目需求，黄河水利职业技术大学，设备以旧换新项目，申报资料复用河南职业技术学院资料。"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewjysno0002o307275pbx7f
cmewmnfxr000so30735e5d5vt	黄河水利职业技术大学	\N	LV2	MEDIUM	\N	\N	450	2025-08-29 09:25:25.743	2025-08-29 09:25:25.743	总金额450万左右三大类产品(机器人、数字孪生、多模数采及AI应用)总计8台埃斯顿机器人，4个6关节+4个SCARA提报word方案及excel参数。	\N	EQUIPMENT_SALES	cmewjysno0002o307275pbx7f	王祝	\N	\N	\N	\N	\N	"1.2025年8月12日，华晟至信，王玉伟的项目需求，黄河水利职业技术大学，设备以旧换新项目，申报资料复用河南职业技术学院资料。"	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewjysno0002o307275pbx7f
cmewmp05k000to307pudi8893	滨州职业学院	\N	LV2	MEDIUM	\N	\N	200	2025-08-29 09:26:38.601	2025-08-29 09:26:38.601	8月14日：1，学校对埃斯顿设备不满意，技术服务中心难以推动。\n8月28日：项目情况：\n1、双高校、双高专业，标杆校；\n2、建设内容：1-6；\n3、2025年预算约350万，其中智能制造部分200万；\n4、学校期望作为试点院校先行建设，也便于作为积累推广的经验；\n5、名单发布后，立即约定面谈建设内容和方案；\n6、学校各部门声音不是很统一，如果能邀请到教育部领导来校指点，那将非常有利于项目顺利推进	\N	EQUIPMENT_SALES	cmewjysno0002o307275pbx7f	李花宝	\N	\N	\N	\N	\N	"1，8月14日对接市场人员\\n2，提供给市场人员产品方案"	1，提供给市场人员产品方案	\N	\N	\N	\N	\N	\N	ACTIVE	cmewjysno0002o307275pbx7f
cmewmtdvx000xo3079r48sb4g	成都航空职业技术大学	\N	LV2	MEDIUM	\N	\N	300	2025-08-29 09:30:03.022	2025-08-29 09:30:03.022	1，学校有较为成熟的智能制造设备，设备功能方向都是靠近飞行器制造的。并且有5轴加工中心，已经有产业服务情况。考虑推技术服务中心方案。\n2，8.28 今年项目预算300万。	\N	\N	cmewjysno0002o307275pbx7f	梁重阳	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewjysno0002o307275pbx7f
cmewmui16000yo307idfd3l49	烟台汽车工程职业学院	\N	LV2	MEDIUM	\N	\N	200	2025-08-29 09:30:55.05	2025-08-29 09:31:12.84	1，8.15 项目金额预计680万，学校有较为成熟的智能制造设备。考虑推技术中心服务方案。\n2，8.28 今年项目预算200万。	\N	\N	cmewjysno0002o307275pbx7f	闫留全	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewjysno0002o307275pbx7f
cmewmvsvq0010o307y3r2lzq6	河南职业技术学院	\N	LV2	MEDIUM	\N	\N	450	2025-08-29 09:31:55.766	2025-08-29 09:32:13.195	总金额450万左右三大类产品(机器人、数字孪生、多模数采及AI应用)总计8台埃斯顿机器人，4个6关节+4个SCARA提报word方案及excel参数，学校计划8月20日提报，推动做明年计划	\N	EQUIPMENT_SALES	cmewjysno0002o307275pbx7f	王志刚	\N	\N	\N	\N	\N	"1，2025年8月12日，华晟至信，王玉伟的项目需求，河南职业技术学院拟申报成立智能制造学院，该申报工作将重点围绕工业机器人技术和机电一体化技术专业展开。"	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewjysno0002o307275pbx7f
cmewmzckn0012o307d522io4l	辽宁装备－工业互联网专业项目升级	\N	LV2	LOW	\N	\N	150	2025-08-29 09:34:41.255	2025-09-01 01:41:45.352	预计投入金额约为150万元（公司内部成本），投建工业互联网平台，我部门输出硬件平台的成本、台套数及建设方案；	\N	\N	cmewhbju40006l77q9qucwih9	汉兴城	150	\N	\N	\N	\N	"1、2025年3月18日，2024年已投入1套工业互联网运维与实施教学平台及5套工厂数据采集与监视控制开发平台，结合人陪方案在此基础上对平台进行升级，便于开展教学；\\n2、2025年3月25日，向苑部输出关于本次核算的项目成本及台套数量，及平台的方案；"	无	无	\N	\N	\N	\N	\N	ACTIVE	cmewhbju40006l77q9qucwih9
cmewmsnhs000wo307u8r9q7lu	吉利学院-工业机器人专业实验室建设	\N	LV2	LOW	\N	\N	100	2025-08-29 09:29:28.816	2025-09-01 01:42:39.277	校方预算150万，建设工业机器人专业相关设备，前期有华数、新松的对手公司提供过方案，重点参考华数的方案；	\N	OPERATION	cmewhbju40006l77q9qucwih9	符正刚	100	60	\N	\N	\N	"1、2025年3月6日，输出关于工业机器人专业及虚拟仿真的建设方案及成本报价；\\n2、2025年3月13日，目前学校正在进行预算审批阶段；\\n3、2025年5月9日，和市场沟通，采购需求调整至100万，共采集8台基础机器人工作站，客户主要对价格比较关注，根据哪家公司价格低进行采购（主要参数为：艾利特）；"	无	无	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmewmpa0y000uo3077pagwafz	昆明工业职业技术学院－工业数据采集实训台	\N	LV2	LOW	\N	\N	300	2025-08-29 09:26:51.394	2025-09-01 01:39:58.883	计划建设50套工厂数据采集与监视控制教学平台，总计300万预算，客户对部分核心硬件（伺服、变频等)有定制化要求；	\N	\N	cmewhbju40006l77q9qucwih9	史强	300	170	\N	\N	\N	"1、2025年2月14日，针对校方提出的定制化需求，输出布局、成本核算及实训台硬件配置清单；建议学校自行采购软件及电脑桌椅。\\n2、2025年3月10日，由于本年度已将财政预算投向“新型电气系统”实验室建设，需今年九月进行资金申报，最快需明年进行教学实验室的建设；后续持续跟进项目申报落地及中间的过程；"	无	无	\N	\N	\N	\N	\N	ACTIVE	cmewhbju40006l77q9qucwih9
cmewn0f240013o307spj0cu1g	西安汽车职业大学	\N	LV2	MEDIUM	\N	\N	345	2025-08-29 09:35:31.132	2025-08-29 09:36:52.79	1、2025.1市场张重总对接的宁德时代的需求，开发宁德时代电池系统故障检测与维修作业教具；\n2、2025.2.17已整理初版教具设计PPT方案发张重审核；\n3、2025.3.11，完成新能源电池教学平台供应商初步调研并沟通定制事宜；\n4、2025.3.18，接待宁德时代来访三位领导，就初步框架协议达成合作意向。\n5、2025.3.28对课程供应商调研并发需求要报价，配合课程开发；给市场周年琴整理该项目的从签协议到交付验收的大体规划；\n6、2025.4.3，张重反馈项目预计清明节后签约，不走招投标；接待供应商北京百通科信来访，沟通开发宁德时代硬件教具和课程；\n7、2025.6月底，宁德、华晟和学校三方签约；\n8、7.11市场周年琴反馈走单一来源采购；\n9、对双方合同进行审核；\n10、市场周年琴反馈已签合同345万。	\N	\N	cmewhbjtz0004l77q8bes7332	周年琴	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CLOSED	cmewhbjtz0004l77q8bes7332
cmewn3pwm0014o307tmmu0fo1	成都西华大学（宁德时代牵引）	\N	LV2	MEDIUM	\N	\N	200	2025-08-29 09:38:05.158	2025-08-29 09:38:05.158	1、2025.3.20张重总临时建群，要求我配合周年琴做成都西华大学招投标工作，具体要求先提供方案和效果图；\n2、2025.3.28学校老师已汇报，市场周年琴意思等消息；\n3、2025.5.7项目跟进，市场周年琴反馈招投标工作正在推进中，预计6月份招投标，有新的进展随时同步；\n4、6.11宁德时代提供的产品参数审核；下午招投标需求开会；6.12整理评分办法；\n5、6.16跟进上周末沟通提供给学校的挂网参数及评分办法结果，学校流程中，准备挂网；6.17补充一个核心产品；6.19跟进落实场地，然后准备设计图纸；\n6、6.23周年琴反馈：上周学校有讨论，但还没有确定，等定下来，我第一时间同步；\n7、7.11跟进招投标挂网，准备场地平面图，学校还没给反馈；\n8、7.21西华大学动力电池故障检测诊断实验设备采购项目挂网方案修改补充；\n9、8.6按客户要求重新修改评分办法，视频去了；	\N	\N	cmewhbjtz0004l77q8bes7332	周年琴	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmewnf8xc0016o307126or9wf	呼伦贝尔学院林草沙综合治理智能装备产业学院	\N	LV2	MEDIUM	\N	\N	693	2025-08-29 09:47:03.024	2025-08-29 09:47:12.89	1、2024.7.15提供林草沙综合治理智能装备产业学院基地建设方案；\n2、2025.2.27结合客户新发展方向需求，提供我们之前规划的农机配件方向智能制造产线的建设方案；\n3、2025.3.7学校9月份钱到不了，考虑教育投入，整理项目配置报价单及成本核算（大约350万）；\n4、2025.3.25接待客户来访，具体商谈教育合作；因学校没钱且转成教育投入，等后续消息。\n5、7.2上午九点联合运营和埃斯顿秦勇沟通五中心合作项目；后续等运营跟学校沟通后再确定；\n6、7.8再就该项目推进，学校有意去埃斯顿，同时签就业基地协议，前期沟通中；\n7、7.12提供三方协议给埃斯顿秦勇，7.16反馈可以盖章，又联系运营胡然，等公司过审协议；\n8、7.24提供沟通会议流程跟秦勇确认；\n9、8.6配合运营协调下周学校去埃斯顿时间；\n10、8.12学校到埃斯顿拜访并签约，沟通挺好；	\N	\N	cmewhbjtz0004l77q8bes7332	胡然	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtz0004l77q8bes7332
cmewn7juh0015o3071jts8vf3	重庆城市职业学院互联网+智能制造产教融合实践基地	\N	LV2	MEDIUM	\N	\N	900	2025-08-29 09:41:03.929	2025-08-29 09:47:21.516	1、2025.2.11市场反馈，要求不要工业机器人、单项不能低于50万，重新规划了学校以旧换新的配置报价单（修改为协作机器人、工业互联网、数字孪生等方向设备），共计900万，并提供教育领域重大设备更新清单发市场；\n2、2025.2.13，结合之前配置清单且按智能制造研发中心、智能制造数字工厂、产教融合培训中心、创新与技术服务中心及产教融合展示中心来设计，编写初版实训室建设立项申报书发市场；\n3、2025.3.13市场反馈现在学校也没想好建设什么。让我们先根据这几个中心提方案，但按最早申报工业机器人一版方案再修改，提供二版实训室建设立项申报书；	\N	\N	cmewhbjtz0004l77q8bes7332	贾永安	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtz0004l77q8bes7332
cmewngx8i0017o307go42pcn1	重庆建筑工程职业学院以旧换新	\N	LV2	MEDIUM	\N	\N	310	2025-08-29 09:48:21.186	2025-08-29 09:48:21.186	学校以旧换新项目，去年申报，现已获批，按310万规模提交了产品方案及参数，学院专家审核后交审计评审中。\n1、2023.7.7学校跟我们合作现场工程师项目；\n2、2024.7.22帮学校做的400万以旧换新申报，包括工业机器人和工业互联网两大块；\n3、2025.3.25项目获批，但钱未到账，还需再提供方案过会；\n4、2025.4.3客户反馈产品方案要更细化，再整理一版给客户；\n5、2025.4.9讨论会；4.10晚上再出一版；4.11内部评审后发客户，整理PPT产品介绍，又给出WORD版详细产品介绍；\n6、2025.4.21项目过专家审核；\n7、2025.4.23重新梳理一版过审计方案；\n8、2025.5.30贾永安反馈项目还在审计，另外等经费下来；\n9、6.25市场贾永安反馈目前都是等资金状态；\n10、7.5为三方比较需要重新修改配置报价单和参数，周末出差重庆现场支持；\n11、跟进项目进展，7.17问市场贾永安反馈还没消息；	\N	\N	cmewhbjtz0004l77q8bes7332	贾永安	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmewnirzo0018o3075h2b0un6	贵州工业职业技术学院	\N	LV2	MEDIUM	\N	\N	200	2025-08-29 09:49:47.7	2025-08-29 09:49:47.7	去年学校做科研中心，提供过方案没落；今年市场史强推动学校准备做科研和技术服务两个中心，已拜访了埃斯顿，现需要调研当地企业再确定进一步方案。\n1、2024.8.6提供一版方案，做工业机器人科研中心（偏焊接），后续张伟总去现场沟通过一次，没结果。\n2、2025.3.10帮跟埃斯顿秦勇要到其西南四省工业机器人的市场数据，给市场史强。\n3、2025.4.18学校拜访埃斯顿；\n4、2025.4.21跟朱部、史强和埃斯顿秦勇沟通项目情况；\n5、2025.4.28内部沟通讨论，准备先调研再出方案；\n6、2025.5.7内部沟通调研方案，并告知市场史强还需学校一起；\n7、2025.5.12市场史强反馈学校有意做矿业方向，具体他联系好给我名单先网上调研准备下，再跟学校进一步聊；2025.5.15跟进市场史强去学校，说是明天去；2025.5.16拿到学校合作企业的名单；\n8、2025.5.23给出调研2家企业及推荐理由；\n9、2025.5.30史强反馈学校还未给结果；\n10、2025.6.9史强反馈没进展；\n11、跟进史强说等忙完深圳会后再联系；\n12、8.25配合市场史强整理贵州工业、华晟及埃斯顿的三方框架协议；	\N	\N	cmewhbjtz0004l77q8bes7332	史强	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtz0004l77q8bes7332
cmewnmlmg0019o3072yohpvwf	河南工业和信息化职业学院（华晟牵引项目与宁德合作）	\N	LV2	MEDIUM	\N	\N	600	2025-08-29 09:52:46.073	2025-08-29 09:53:02.573	1、2025.5.12余总转发张重总需求；5.13跟张重总沟通具体需求，建项目沟通群；\n2、2025.5.14市场王爱鹏反馈宁德时代职教出海双基地建设项目，分两期建设，总体600万，今年先推动建国内基地，需要5.20输出WORD版方案；\n3、2025.5.22输出方案并内部汇报，然后修改后发给市场；	\N	\N	cmewhbjtz0004l77q8bes7332	王爱鹏	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtz0004l77q8bes7332
cmewnnpf7001ao307pwe3zyex	遂宁工程职业学院	\N	LV2	MEDIUM	\N	\N	200	2025-08-29 09:53:37.651	2025-08-29 09:53:37.651	1、运营王辉项目，2025.4.1给初版配置报价单和增设两个专业名称的建议；\n2、2025.4.2跟王辉沟通后再调整配置报价单；\n3、2025.4.3结合陶总意见重新修改配置报价单，经审核发王辉；\n4、2025.4.18运营王辉说客户还未回复；\n5、2025.5.12史强意思这个学校民办的，近期准备推动双方高层见面会谈，筹划邀请校领导去北京；\n6、2025.6.9史强反馈客户17号去深圳，和姚总谈专业合作；\n7、6.30根据姚总要求再出一版PPT方案；7.1对方案进行美化后发出；	\N	\N	cmewhbjtz0004l77q8bes7332	史强	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtz0004l77q8bes7332
cmewnovb1001bo307luwx0svy	北京科技职业大学（北京百通牵引项目与宁德合作）	\N	LV2	MEDIUM	\N	\N	300	2025-08-29 09:54:31.933	2025-08-29 09:54:47.411	1、2025.5.22接到领导安排的项目需求，跟市场王爱鹏对接后进一步获取项目信息，沟通结果发邮件；\n2、2025.5.23开始整理准备输出北京科技职业大学宁德时代产业学院方案；\n3、2025.5.30整理初稿，发市场审核；\n4、2025.6.11下午跟市场王爱鹏等内部汇报方案；\n5、8.20结合市场李宗辉需求提供新版方案；	\N	\N	cmewhbjtz0004l77q8bes7332	李宗辉	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmewnpt1m001co307q7lfql83	潍坊理工学院	\N	LV2	MEDIUM	\N	\N	500	2025-08-29 09:55:15.658	2025-08-29 09:55:15.658	1、2025.5.22运营冯超拜访客户需要支持，提供智能制造相关资料并解答；\n2、2025.6.6整理潍坊理工学院“华晟-埃斯顿五中心”建设方案Word初版；\n3、2025.6.10跟市场冯超说明方案，并联系埃斯顿秦勇审核方案，准备给学校一起汇报；\n4、应市场冯超需求，按学校给的模板填报实验室建设表；\n5、6.23遂宁项目启动沟通，准备出方案；6.27方案汇报沟通；\n6、6.26根据市场冯超需求，提供智能制造机加产线详细的产品资料；\n7、6.30应市场冯超需求，准备跟客户汇报，后没消息；\n8、7.11上午给学校领导汇报，会后按客户需求重新调整产品配置；\n9、7.14再新出一版配置清单和产品介绍给市场，7.15根据反馈意见再修改一般，同时补充场地平面规划图；\n7.28结合新需求再次修改补充配置清单和产品介绍；	\N	\N	cmewhbjtz0004l77q8bes7332	冯超	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmewnqdrs001do307glb88x85	宁德职院（宁德牵引）	\N	LV2	MEDIUM	\N	\N	328	2025-08-29 09:55:42.52	2025-08-29 09:55:42.52	1、2025.5.22市场周年琴提出为学校规划场地需求，联系公司设计给出图；\n2、2025.5.27马胜叶跟进平面图输出初版，对其审核修改后发客户；\n3、2025.6.10应市场周年琴需求，编写宁德职业技术学院创新人才培养项目采购方案征集需求，以及采购方案征集公告，提供参考；\n4、结合报价及产品参数变化，对新能源电池后市场人才实训基地建设采购方案征集需求、新能源电池后市场人才实训基地建设方案修改补充；\n5、宁德职业技术学院《新能源电池后市场人才实训基地建设项目》采购方案征集公告编写，6.25开会要求出1主+3副方案，6.26出初版方案，6.27讨论修改定稿；\n6、6.30开会沟通审核并确认最终宁德职业技术学院《新能源电池后市场人才实训基地建设项目》采购方案；\n7、7.10反馈PB中了方案，下午和晚上开会商量后续招投标参数及评分办法；\n8、修改招投标方案，7.18上午出最终稿；\n9、跟进项目，预计下周挂网；\n10、参加项目启动会；\n11、准备标书，8.7准备技术文件，8.8内部评审，再提交；\n12、8.14投标文件一审，修改补充；8.15二审；\n3、8.19投标，中标328万；8.20整理分项报价表及型号给周年琴；	\N	\N	cmewhbjtz0004l77q8bes7332	周年琴	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CLOSED	cmewhbjtz0004l77q8bes7332
cmewnqu4z001eo307dnr6q1og	四川信息职业技术学院	\N	LV2	MEDIUM	\N	\N	\N	2025-08-29 09:56:03.732	2025-08-29 09:56:03.732	1、2025.7.8去现场配合埃斯顿技术服务中心汇报；\n2、7.8配合朱部现场汇报；\n3、客户来公司准备PPT，因当地产业基础差，后需考虑补充结合教学和当地数字化转型需求再整理一版方案；	\N	\N	cmewhbjtz0004l77q8bes7332	贾永安	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtz0004l77q8bes7332
cmewnrzbq001fo307tzkqyu8u	山西交通技师学院（宁德牵引）	\N	LV2	MEDIUM	\N	\N	118.8	2025-08-29 09:56:57.11	2025-08-29 09:56:57.11	1、5.28接到项目信息和需求：山西省省级政府采购需求申报表；\n2、5.29就张重总设计的控标点进行修订补充，晚上开会再次沟通后确定；\n3、7.15周年琴发出“山西省技工院校新能源汽车制造与装配专业高水平实训基地建设项目新能源汽车电池检测工作站设备采购项目”让补充参数和评分办法；7.16整理招投标方案，包括技术参数和评分办法；7.17再次整理，多次修改后发出最终版；\n4、7.24招标公示已经发出，我们是包3，获取标书5个工作日，需要线上注册，投标也是线上投标，标书提交日期为8月14日9：30 ；\n5、7.29参加项目启动会，开始准备标书技术部分；\n6、8.4修改技术文件；8.5提交市场一版，还缺证明材料，联系市场要；8.7晚上标书评审；\n7、8.11二审，8.14上午投标，已中标；\n8、8.18给市场蒋东东提供项目所需产品的型号；	\N	\N	cmewhbjtz0004l77q8bes7332	周年琴	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CLOSED	cmewhbjtz0004l77q8bes7332
cmewnsgl6001go307s3y0wfkx	贵州食品职院	\N	LV2	MEDIUM	\N	\N	\N	2025-08-29 09:57:19.482	2025-08-29 09:57:19.482	1、7.14提供先进制造综合教学实训室的标准方案；	\N	\N	cmewhbjtz0004l77q8bes7332	史强	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbjtz0004l77q8bes7332
cmewnt7cb001ho3070qwtujw0	浙江机电职业技术大学(职教中心项目)	\N	LV2	MEDIUM	\N	\N	\N	2025-08-29 09:57:54.156	2025-08-29 09:57:54.156	1、8.12下午接到项目；8.13对接市场沟通需求。\n2、8.14跟市场周年琴沟通项目情况并要申报书；预计19号去学校沟通，邀请一起去；\n3、8.19上午到校参加沟通会，学校戴光麟副校长参会，以智能智造学院牵头申报的项目，作为标杆校五个中心据说都会做。我们主要以中兴通讯浙江分公司新业务总监蒋军辉带队（12人）汇报项目整体情况，语料及智能体的应用搜集为主，也是优先要做的，具体到智能智造实训产品尚未有；学校领导近段忙于搞比赛，27号会去参观中兴在南京的滨江智能智造工厂。	\N	\N	cmewhbjtz0004l77q8bes7332	周年琴	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmewntm58001io30795rs8aar	宁波职业技术学院(职教中心项目)	\N	LV2	MEDIUM	\N	\N	\N	2025-08-29 09:58:13.34	2025-08-29 09:58:13.34	1、8.12下午接到项目；8.14对接市场沟通需求。\n2、8.14跟市场周年琴沟通项目情况并要申报书；预计20号去学校沟通；\n3、8.20下午到校参加沟通会，学校王琪副校长参会，以阳明学院牵头申报的项目。我们主要以中兴汇报项目整体情况，语料及智能体的应用搜集为主，也是优先要做的，具体到智能智造实训产品尚未有；	\N	\N	cmewhbjtz0004l77q8bes7332	周年琴	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmewnu1dg001jo307xac2t6bx	温州职业技术学院(职教中心项目)	\N	LV2	MEDIUM	\N	\N	\N	2025-08-29 09:58:33.076	2025-08-29 09:58:33.076	1、8.12下午接到项目；8.13对接市场沟通需求。\n2、8.14跟市场周年琴沟通项目情况并要申报书；预计21号去学校沟通；\n3、8.21上午到校参加沟通会，学校王志梅副校长因有事未来，由教务黄河处长主持，以智能智造学院牵头申报的项目。我们主要以中兴汇报项目整体情况，语料及智能体的应用搜集为主，也是优先要做的，具体到智能智造实训产品尚未有；	\N	\N	cmewhbjtz0004l77q8bes7332	周年琴	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmewnvbmt001lo3074lxfz3n3	广西水利电力职业技术学院(职教中心项目)	\N	LV2	MEDIUM	\N	\N	\N	2025-08-29 09:59:33.03	2025-08-29 09:59:33.03	1、8.12下午接到项目；8.14对接市场沟通需求。\n2、8.14跟市场李露沟通项目情况并要申报书；具体情况如下：（1）学校入选国双高，整体预算1650万；（2）已跟学校说了入选项目，预计9月份去跟领导沟通敲定今年具体经费；（3）校领导刘校刚上任，较重视项目，由教务处统筹，还有信息中心和二级学院；\n3、8.26参与市场李露给张勇总内部汇报；8.29内部开会沟通方案；	\N	\N	cmewhbjtz0004l77q8bes7332	李露	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmewnuibc001ko307mk15ld5g	江苏航运职业技术学院(职教中心项目)	\N	LV2	MEDIUM	\N	\N	\N	2025-08-29 09:58:55.032	2025-08-29 10:00:26.929	1、8.12下午接到项目；8.14对接市场沟通需求。\n2、8.14跟市场宋如广沟通项目情况并要申报书；具体情况如下：（1）学校是国双高，交通厅下属，关系人是书记；（2）前期王志恒去过学校沟通，服务部分（智能体采购）分3年共600万；设备部分（算力平台）校企共建，硬件学校采购340万，软件公司投建340万；（3）学校新建校区，智能制造相关专业也新建，有经费但是得明年了，预计9月份签约可以一起去拜访，学校预计11-12月进行明年申报；\n3、8.25下午两点内部沟通；学校以智能智造牵头申报，先是服务600万，后是产品680万，需要统筹考虑，配合学校编写招标文件；8.28宋如广说9月再说；	\N	\N	cmewhbjtz0004l77q8bes7332	宋如广	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbjtz0004l77q8bes7332
cmf0gl28e001oo307ifxyvx3r	摩洛哥阿加迪尔国际大学的实验室建设方案	\N	LV2	LOW	\N	\N	200	2025-09-01 01:46:41.678	2025-09-01 01:46:41.678	协助支持ICT的人员输出“工业物联网实验平台”的报价清单和平台相关的产品介绍；资金来源：公司50%，校方50%；	\N	EQUIPMENT_SALES	cmewhbju40006l77q9qucwih9	苑艺	\N	\N	\N	\N	\N	"1、2025年4月11日，协助ICT的人员输出“工业物联网实验平台”的报价清单和平台相关的产品介绍；\\n2、2025年5月19日，和ICT部门确认可以支撑的课程；"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmf0wvm3x0001ql071ifyz6bb	CORS修复测试项目	验证CORS配置修复后的项目创建功能	LV1	MEDIUM	\N	\N	\N	2025-09-01 09:22:47.853	2025-09-01 09:22:47.853	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmf0wvfnf0000ql078b5vpkfc
cmf0gmfc9001po307pzg10qpz	云南理工职业学院	\N	LV2	LOW	\N	\N	300	2025-09-01 01:47:45.321	2025-09-01 01:47:45.321	项目简介：此学院为民办专科学校，想要对工业机器人技术、机电设备技术、机电一体化技术三个专业进行投建；初步预计为6-8个实验台及2个机房的电脑桌椅；\n资金来源：学费分成基地投建的模式；目前预算投建成本为300万；	\N	OPERATION	cmewhbju40006l77q9qucwih9	汪林发	\N	\N	\N	\N	\N	"1、2025年4月21日，与市场人员共沟通，此项目已经交流多轮，需输出建设方案PPT、产业学院基地建设配置清单、三个专业的课程体系设计（规划专业核心课），计划于本周五下班前输出初稿；\\n2、2025年4月25日，输出第一版配置清单；\\n3、2025年5月15日，输出第二版配置清单；\\n4、2025年5月28日，合算对应的配置清单的成本；"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmf0gnk7z001qo307mnps57hm	宁夏某X项目	\N	LV2	MEDIUM	\N	\N	100	2025-09-01 01:48:38.304	2025-09-01 01:48:38.304	1、2025年4月22日，学校已经挂采购意向；满足中职学生平时实训和中职学生技能大赛为主，预算100万；评估项目可行性，需要输出产品参数和报价；\n2、经成本评估，无法满足需求；	\N	\N	cmewhbju40006l77q9qucwih9	崔想	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmf0gp8na001ro307h26bd30c	湖北工业大学	\N	LV2	LOW	\N	\N	300	2025-09-01 01:49:56.614	2025-09-01 01:49:56.614	运营人员沟通，需要结合现有的设备（1套码垛工作站、1套去毛刺工作站、1套数字加工工作站、5套F01工作站、40套虚拟仿真软件、2套PLC自动化）新增设备形成数字化柔性功能；将上述设备的数据进行采集；需要配置有：MES/SCADA/大屏幕/AGV/服务器/形成完善的数字化柔性体系；资金：商务报价300万；	\N	OPERATION	cmewhbju40006l77q9qucwih9	李山旭	\N	\N	\N	\N	\N	"1、2025年4月27日，与运营人员共沟通，需要结合现有的设备（1套码垛工作站、1套去毛刺工作站、1套数字加工工作站、5套F01工作站、40套虚拟仿真软件、2套PLC自动化）新增设备形成数字化柔性功能；将上述设备的数据进行采集；需要配置有：MES/SCADA/大屏幕/AGV/服务器/形成完善的数字化柔性体系；\\n2、2025年5月7日，向运营人员输出数字化柔性建设方案；"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmf0gs1z5001so307sh92f7dg	湖北工业大学-机械机械加工产线	\N	LV2	LOW	\N	\N	800	2025-09-01 01:52:07.937	2025-09-01 01:52:07.937	运营人员，希望提供一个标准的机械加工产线建设方案；	\N	OPERATION	cmewhbju40006l77q9qucwih9	李山旭	\N	\N	\N	\N	\N	"1、2025年4月27日，与运营人员沟通，希望提供一个标准的机械加工产线建设方案；\\n2、2025年5月9日，向运营人员输出机械机械加工产线建设方案"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmf0gt1lg001to30757et1cql	苏大项目组	\N	LV2	LOW	\N	\N	\N	2025-09-01 01:52:54.1	2025-09-01 01:52:54.1	市场提出的需求汇总：\n1、联合实验中心：设备清单和功能目标；联合实验中心，如何共同开展一些研发课题？\n2、区域技术服务中心，埃斯顿方面对于软硬件条件的要求，业务流程如何对接、人员技能转移、备品备件、收费及分成模式；\n且区域技术中心最好具备设备代理销售，以便开展一些集成服务。我理解的技术服务中心是以产品为基础的综合服务能力，不只是维护。\n3、埃斯顿技能认证体系的标准。\n4、以埃斯顿产品为主体的实训设备清单。	\N	OPERATION	cmewhbju40006l77q9qucwih9	赵峰	\N	\N	\N	\N	\N	"1、2025年5月19日，与市场人员共沟通赵峰反馈，目前无明确的方向，下一步需要，主要是希望产研部门出具不同类型的建设方案，在由市场人员进行选择性评审，推广；\\n2、2025年5月21日，市场人员希望指导埃斯顿可以具体给出什么支撑；"	\N	\N	\N	\N	\N	\N	\N	INACTIVE	cmewhbju40006l77q9qucwih9
cmf0xap540003ql07kgrj5620	前端修复测试项目	验证前端API配置修复	LV1	MEDIUM	\N	\N	\N	2025-09-01 09:34:31.625	2025-09-01 09:34:31.625	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmf0xap430002ql07ejtsqdwm
cmf0y358e0005ql07xd5320li	配置修复测试项目	测试nginx配置修复后的项目创建功能	LV1	MEDIUM	\N	\N	\N	2025-09-01 09:56:38.846	2025-09-01 09:56:38.846	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmewhbinj0000l77quksk2sa5
cmewjt1pp0000o307dlwkl1y6	东南大学-室内小型移动机器人	\N	LV9	HIGH	\N	\N	277	2025-08-29 08:05:48.397	2025-09-01 10:10:49.487	东南大学-室内小型移动机器人，273W，总计6中产品，OEM及外购。\n第三方公司中标，实际合同金额255万（核算奖金的金额）	\N	EQUIPMENT_SALES	cmewhbjtu0002l77qgr8t9vm3	崔想	273	210	10	53	\N	"1、2025年1月中标，计入2025年业绩\\n2、2025年6月10日，百路公司与我司之间的验收单已经完毕。"	\N	\N	\N	\N	[{"userId": "cmewhbjtu0002l77qgr8t9vm3", "responsibilities": "售前方案，客户交流"}]	[{"userId": "cmewhbju10005l77qb8tbg5a7", "responsibilities": "招投标支持"}]	[]	ACTIVE	cmewhbjtu0002l77qgr8t9vm3
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: username
--

COPY public.users (id, email, username, name, avatar, password, role, "createdAt", "updatedAt") FROM stdin;
cmewhbinj0000l77quksk2sa5	admin@example.com	admin	Administrator	\N	$2b$12$QpQLrDJ0IDB6FJCImfQvwOvT5liR5uYAEsLJtgt/9iWsms9PeaxN.	ADMIN	2025-08-29 06:56:11.311	2025-08-29 06:56:11.311
cmewhbjtu0002l77qgr8t9vm3	li.zhaohong@huatec.com	li.zhaohong	李赵红	\N	$2b$12$kTT9ZlrToxpgLJKAf10Rq..hXQEyCno0.jz6RDWqohNs.qap0DGNu	USER	2025-08-29 06:56:12.835	2025-08-29 06:56:12.835
cmewhbjtx0003l77q5pv59r5l	zhu.baitong@huatec.com	zhu.baitong	朱百通	\N	$2b$12$kTT9ZlrToxpgLJKAf10Rq..hXQEyCno0.jz6RDWqohNs.qap0DGNu	USER	2025-08-29 06:56:12.837	2025-08-29 06:56:12.837
cmewhbjtz0004l77q8bes7332	wang.peng@huatec.com	wang.peng	王鹏	\N	$2b$12$kTT9ZlrToxpgLJKAf10Rq..hXQEyCno0.jz6RDWqohNs.qap0DGNu	USER	2025-08-29 06:56:12.839	2025-08-29 06:56:12.839
cmewhbju10005l77qb8tbg5a7	zhang.yanlong@huatec.com	zhang.yanlong	张延龙	\N	$2b$12$kTT9ZlrToxpgLJKAf10Rq..hXQEyCno0.jz6RDWqohNs.qap0DGNu	USER	2025-08-29 06:56:12.841	2025-08-29 06:56:12.841
cmewhbju40006l77q9qucwih9	zhang.pengbo@huatec.com	zhang.pengbo	张蓬勃	\N	$2b$12$kTT9ZlrToxpgLJKAf10Rq..hXQEyCno0.jz6RDWqohNs.qap0DGNu	USER	2025-08-29 06:56:12.844	2025-08-29 06:56:12.844
cmewjxpun0001o307u3cm9rey	ma.shengye@huatec.com	ma.shengye	马胜叶	\N	$2b$12$Hq1xuNHqTLq8Ep2cfoUXiuguaod7347iDPXi3bXcXNiL/W6qTXCee	USER	2025-08-29 08:09:26.304	2025-08-29 08:09:26.304
cmewjysno0002o307275pbx7f	liu.mingzhen@huatec.com	liu.mingzhen	刘明震	\N	$2b$12$IGTu2LXBDjwYKxmFmJ3ICuSVDEDa8cXtuy1HbKXsMxOJInO.97GiG	USER	2025-08-29 08:10:16.597	2025-08-29 08:10:16.597
cmewk6cbw0006o3078gqfvxsz	xing.nan@huatec.com	xing.nan	邢楠	\N	$2b$12$rBdm411srcqmAh9Ec3WX2.NflSypjb1ZCAUNB3n2nfVruL9jXy03G	USER	2025-08-29 08:16:08.685	2025-08-29 08:16:08.685
cmf0sflc00000ql0719hu8ift	test@example.com	testuser	\N	\N	$2b$12$5.YkdfRNzcUeGcrSIIXBSOct8k9o87GyzUVxqxaCKBWfEfuFMngy6	USER	2025-09-01 07:18:21.889	2025-09-01 07:18:21.889
cmf0wvfnf0000ql078b5vpkfc	test2@example.com	testuser2	\N	\N	$2b$12$Iyh75/LM9SEvXgvLO0NM4Op5kZ71faHXMWYYC8ZjrEqQSjEb3IdLm	USER	2025-09-01 09:22:39.483	2025-09-01 09:22:39.483
cmf0xap430002ql07ejtsqdwm	test3@example.com	testuser3	\N	\N	$2b$12$ta/DAoOp7WbsBymffs2I0eP5Vpt5e/fexaRh1OPdwgRuylbaJ4egm	USER	2025-09-01 09:34:31.587	2025-09-01 09:34:31.587
\.


--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: username
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: username
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: username
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_username_key; Type: INDEX; Schema: public; Owner: username
--

CREATE UNIQUE INDEX users_username_key ON public.users USING btree (username);


--
-- Name: projects projects_ownerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: username
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT "projects_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: projects projects_projectManagerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: username
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT "projects_projectManagerId_fkey" FOREIGN KEY ("projectManagerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict Un8T8WbZ45bb84tUMfVq7HMvGJNBdDXDILTqvQ0QtHB6oVabJXbPE3JcfvMxdQv

