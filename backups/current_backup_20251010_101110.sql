--
-- PostgreSQL database dump
--

\restrict VDF8o4CHK3TyiTA1CsDnj1QLIacRFZMn7w6CMhkbSgS5RmuRbLMzZUyvt3rR3kw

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
-- Name: Priority; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."Priority" AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'URGENT'
);


ALTER TYPE public."Priority" OWNER TO postgres;

--
-- Name: ProjectCategory; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ProjectCategory" AS ENUM (
    'INACTIVE',
    'ACTIVE',
    'KEY',
    'CLOSED'
);


ALTER TYPE public."ProjectCategory" OWNER TO postgres;

--
-- Name: ProjectOwnership; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ProjectOwnership" AS ENUM (
    'EQUIPMENT_SALES',
    'OPERATION',
    'INDUSTRY_SERVICE'
);


ALTER TYPE public."ProjectOwnership" OWNER TO postgres;

--
-- Name: ProjectStatus; Type: TYPE; Schema: public; Owner: postgres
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


ALTER TYPE public."ProjectStatus" OWNER TO postgres;

--
-- Name: UserRole; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."UserRole" AS ENUM (
    'ADMIN',
    'USER'
);


ALTER TYPE public."UserRole" OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: username
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO username;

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
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: username
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
f6bd05a6-fb02-48d3-9660-76002831b6df	cfc8a9a1b2bf50a048a3c62f3493177e937ea02354a13cd7112bef05c6b23252	2025-10-09 11:58:54.305707+00	20250828011312_init	\N	\N	2025-10-09 11:58:54.269702+00	1
\.


--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: username
--

COPY public.projects (id, name, description, status, priority, "startDate", "endDate", budget, "createdAt", "updatedAt", "projectIntro", "supportTime", "projectOwnership", "projectManagerId", "marketStaff", "contractAmount", "materialCost", "deliveryCost", "grossProfit", "grossProfitRate", milestones, "weeklyWork", "nextWeekPlan", "weeklyWorkLastEditedAt", "nextWeekPlanLastEditedAt", "firstStageTeam", "secondStageTeam", "thirdStageTeam", category, "ownerId") FROM stdin;
cmgk6byfp0000pvx8bq5ssbv6	测试项目	这是一个测试项目	LV2	MEDIUM	\N	\N	\N	2025-10-10 01:34:46.549	2025-10-10 01:34:46.549	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	cmgk6968v0000pvrkxdk5br2f
cmgk697fu0008pvrku0mw7ps0	智慧城市综合管理平台	基于物联网和大数据技术的智慧城市综合管理平台建设项目	LV5	HIGH	\N	\N	5000000	2025-10-10 01:32:38.25	2025-10-10 01:32:38.25	该项目旨在构建一个集成化的智慧城市管理平台，通过物联网传感器、大数据分析和人工智能技术，实现城市基础设施的智能化监控和管理。	项目周期18个月，技术支持3年	\N	cmgk6968v0000pvrkxdk5br2f	Regular User	5200000	1500000	2000000	1700000	32.69	"需求分析完成,系统设计完成,核心模块开发完成"	本周完成了用户权限模块的开发和测试，下周计划开始数据可视化模块的开发。	开始数据可视化模块开发，完成基础图表组件	\N	\N	\N	\N	\N	ACTIVE	cmgk6968v0000pvrkxdk5br2f
cmgk697gf000apvrklntr9rsm	工业物联网监控系统	面向制造业的工业物联网实时监控和预警系统	LV3	MEDIUM	\N	\N	3200000	2025-10-10 01:32:38.271	2025-10-10 01:32:38.271	为制造企业提供设备状态监控、生产数据分析、故障预警等功能的工业物联网解决方案。	项目周期12个月，维护期2年	\N	cmgk696s00001pvrkmkn99o9p	Administrator	3500000	1000000	1200000	1300000	37.14	"需求调研完成,技术方案确定"	本周完成了设备接入协议的调研，下周开始原型系统开发。	开始原型系统开发，完成基础数据采集功能	\N	\N	\N	\N	\N	ACTIVE	cmgk696s00001pvrkmkn99o9p
cmgk697gn000cpvrkwjyrg0k2	数据中心建设项目	企业级数据中心基础设施建设和云平台部署	LV7	HIGH	\N	\N	8000000	2025-10-10 01:32:38.279	2025-10-10 01:32:38.279	建设高可用、高性能的企业级数据中心，包括服务器集群、存储系统、网络设备和云平台软件部署。	建设周期6个月，运维支持5年	\N	cmgk696s00001pvrkmkn99o9p	Administrator	8500000	4000000	2500000	2000000	23.53	"硬件采购完成,机房建设完成,系统部署完成,性能测试完成"	本周完成了系统性能优化和安全加固，下周进行最终验收测试。	进行最终验收测试，准备项目交付文档	\N	\N	\N	\N	\N	ACTIVE	cmgk6968v0000pvrkxdk5br2f
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: username
--

COPY public.users (id, email, username, name, avatar, password, role, "createdAt", "updatedAt") FROM stdin;
cmgk6968v0000pvrkxdk5br2f	admin@example.com	admin	Administrator	\N	$2b$12$vS5y/nhmxUgYNtR/cfB75.ksgTJOCYZoKhjWZfEcuR9jZg7DZ5/Ru	ADMIN	2025-10-10 01:32:36.703	2025-10-10 01:32:36.703
cmgk696s00001pvrkmkn99o9p	user@example.com	user	Regular User	\N	$2b$12$uZFwQHuKb1/pQJ00n2SDkOAvYAx2hPIRFNfXwLFQS9JvgUiTJIDzy	USER	2025-10-10 01:32:37.392	2025-10-10 01:32:37.392
cmgk697f00002pvrk7ejk70a0	li.zhaohong@huatec.com	li.zhaohong	李赵红	\N	$2b$12$1Smv50.kwlxvhydUDLpZtOsEKJH3hEtMdq.eRURcH7xzF6W7UUPx.	USER	2025-10-10 01:32:38.22	2025-10-10 01:32:38.22
cmgk697f40003pvrkvp9qmluw	zhu.baitong@huatec.com	zhu.baitong	朱百通	\N	$2b$12$1Smv50.kwlxvhydUDLpZtOsEKJH3hEtMdq.eRURcH7xzF6W7UUPx.	USER	2025-10-10 01:32:38.224	2025-10-10 01:32:38.224
cmgk697f80004pvrkmrto9svb	wang.peng@huatec.com	wang.peng	王鹏	\N	$2b$12$1Smv50.kwlxvhydUDLpZtOsEKJH3hEtMdq.eRURcH7xzF6W7UUPx.	USER	2025-10-10 01:32:38.228	2025-10-10 01:32:38.228
cmgk697fd0005pvrkdjqxhq3l	zhang.yanlong@huatec.com	zhang.yanlong	张延龙	\N	$2b$12$1Smv50.kwlxvhydUDLpZtOsEKJH3hEtMdq.eRURcH7xzF6W7UUPx.	USER	2025-10-10 01:32:38.233	2025-10-10 01:32:38.233
cmgk697fi0006pvrkovcawxf5	zhang.pengbo@huatec.com	zhang.pengbo	张蓬勃	\N	$2b$12$1Smv50.kwlxvhydUDLpZtOsEKJH3hEtMdq.eRURcH7xzF6W7UUPx.	USER	2025-10-10 01:32:38.238	2025-10-10 01:32:38.238
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: username
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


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
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

GRANT ALL ON SCHEMA public TO username;


--
-- PostgreSQL database dump complete
--

\unrestrict VDF8o4CHK3TyiTA1CsDnj1QLIacRFZMn7w6CMhkbSgS5RmuRbLMzZUyvt3rR3kw

