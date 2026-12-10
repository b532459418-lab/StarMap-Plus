<p align="center"><a href="COMMERCIAL.md">English</a> · <b>简体中文</b></p>

# StarMap Plus 商业授权与 OEM 合作指南

StarMap Plus 默认以 [PolyForm Perimeter License 1.0.1](LICENSE.md) 源码可见协议发布。该协议已免费涵盖绝大多数个人与企业内部商业用途；对于 Perimeter 不涵盖的商业分发、白标 OEM、再授权或商标使用，可按项目签订单独商业许可。

---

## 一、三类典型场景边界自检

| 场景类别 | 是否需要独立商业授权 | 允许与约束要点 | 典型案例 |
| :--- | :---: | :--- | :--- |
| **1. 单位内部使用** | **不需要**（免费适用 Perimeter） | 允许公司在内部安装、修改、自托管给员工用于真实商业工作，不得对外包装为竞品提供给第三方。如需部署协助、SLA 或定制开发，可按项目单独报价。 | 设计院/摄影工作室内部部署 StarMap Plus，供团队管理项目地点、全景图与自定义图层。 |
| **2. 附带告知的普通非竞争性分发** | **不需要**（免费适用 Perimeter） | 允许随附完整的 [LICENSE.md](LICENSE.md) 与 [NOTICE.md](NOTICE.md) 原样或修改后分发，**前提是**：不构成 StarMap Plus 的竞争性替代品、不向第三方再授权、不擅自使用 StarMap 名称与 Logo 背书（见 [TRADEMARK.md](TRADEMARK.md)）。 | 高校科研课题或非竞争工具集成某一非替代模块，完整保留许可与告知声明对外发布。 |
| **3. 竞争性产品 / 白标 OEM / 再授权 / 商标授权** | **必须签订独立商业授权** | 凡满足以下任一情形均需独立授权：① 对外提供替代 StarMap Plus 核心功能/价值的产品或服务（无论免费或收费、云端或插件）；② 白标 / OEM 捆绑交付给客户；③ 向第三方或渠道商再授权；④ 移除必需告知或使用 StarMap 名称/Logo。 | 公司基于 StarMap Plus 换皮打造行业地理 SaaS / 白标桌面端对外售卖，或将自定义 Schema 引擎 OEM 捆绑进自有商业软件。 |

---

## 二、商业授权报价涵盖范围（StarMap Cloud 托管另列）

商业授权按项目定制报价，可按需组合以下条款：
1. **指定机构与产品的商业许可**：明确部署方式、外部客户交付范围、白标/OEM 权限与第三方再授权条款；
2. **品牌与商标附加授权**：按需授予 StarMap 名称/Logo 联合品牌使用权（默认保留，见 [TRADEMARK.md](TRADEMARK.md)）；
3. **版本更新、SLA 支持与定制开发**：安全补丁、版本升级维护、企业部署支持或专属扩展定制；
4. **商业合同保障**：公开源码可见协议不提供的保证与责任条款。

> **StarMap Cloud 托管另列说明**：本仓库商业授权仅涵盖本地/自托管运行的 **StarMap Plus** 软件层。若项目同时需要 **StarMap Cloud** 托管云同步、分享基础设施或专属云租户（仅面向中国大陆以外合规区域提供），将作为独立报价项另行核算与签约。

---

## 三、提交项目询价

你可以直接通过以下任一方式提交完整项目询价单：
1. 在本仓库使用结构化表单创建 Issue：[**提交 Commercial / OEM License Inquiry**](https://github.com/b532459418-lab/StarMap-Plus/issues/new?template=commercial-license-inquiry.yml)
2. 通过仓库内交互式工具（`@starmap/plus` 导出的 `createCommercialInquirySubmission` 或 `npm run dev` 预览页）完成三类场景自检并一键生成标准化询价单；
3. 通过 GitHub 主页 [b532459418-lab](https://github.com/b532459418-lab) 联系许可人 Jiaxin Yang。

请在询价中写明：**机构名称与所在地区、产品形态与交付对象、分发/白标/再授权需求、品牌与商标需求、更新支持或定制开发需求，以及是否需要另列 StarMap Cloud 托管**。

---

## 非法律意见声明

本文件为便于理解的中文说明。如本说明与正式协议条款存在出入，以英文 [LICENSE.md](LICENSE.md) 原文为准；涉及重大商业决策时，请结合贵司法律顾问意见审阅原文。
