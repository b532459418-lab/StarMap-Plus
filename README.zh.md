<p align="center"><a href="README.md">English</a> · <b>简体中文</b></p>

# StarMap Plus

[StarMap](https://github.com/b532459418-lab/StarMap)（开源、本地优先的个人世界图谱与 3D 世界地图）的源码可见高级能力层。

StarMap Plus 提供可选的本地扩展，与 Core 和 Cloud 分别维护。

| 版本 | 许可 | 仓库 |
| --- | --- | --- |
| **StarMap**（Core / 社区版） | MIT | [b532459418-lab/StarMap](https://github.com/b532459418-lab/StarMap) |
| **StarMap Plus**（本仓库） | [PolyForm Perimeter 1.0.1](LICENSE.md) + [商业许可](COMMERCIAL.md) | [b532459418-lab/StarMap-Plus](https://github.com/b532459418-lab/StarMap-Plus) |
| **StarMap Cloud** | 私有 | 不公开 |

Core 提供本地编辑和资料交换。Plus 扩展在用户设备上运行。托管服务与账号订阅归 StarMap Cloud。

## 当前状态

当前包版本为 `0.1.0`。[公开入口](src/index.ts)导出扩展注册表和控制器。开发预览页使用示例数据和模拟宿主。

- [World Graph Loop](src/extensions/worldGraphLoop.ts) 处理本地快照中的实体和关系。
- [自定义图层与结构](src/extensions/customLayersSchema.ts) 提供扩展记录校验、结构变更和导出。
- [商业合作申请](src/commercial/inquiry.ts) 根据使用场景分类并生成待评估的申请，生成申请不会授予许可。

宿主通过 [PlusHost](src/host.ts) 对接。开发预览只能验证扩展接口，正式客户端集成状态需查看对应版本。Cloud 订阅单独管理。

## 快速开始

需要 Node.js 24 及以上和 npm。

```powershell
git clone https://github.com/b532459418-lab/StarMap-Plus.git
cd StarMap-Plus
npm ci
npm run dev
```

打开 `http://127.0.0.1:5175/`，可用示例宿主试用已注册的扩展或预览商业合作申请。

```powershell
npm run lint
npm test
npm run build      # 库构建，输出到 dist/starmap-plus.js
```

## 目录说明

| 路径 | 用途 |
| --- | --- |
| `src/host.ts` | `PlusHost`：Core 暴露给 Plus 的接口，RFC 定稿前刻意保持很小。 |
| `src/extension.ts` | `PlusExtension`、能力名称与 `definePlusExtension()`。 |
| `src/registry.ts` | `createPlusRegistry()`：注册、列出、查找、激活扩展，并按逆序释放。 |
| `src/extensions/` | World Graph Loop、自定义图层与结构、`hello.ts` 生命周期示例。 |
| `src/commercial/` | 校验商业合作信息、判断场景和生成申请。 |
| `src/index.ts` | `@starmap/plus` 包的公开入口。 |
| `src/dev/` | React 开发预览页，不进入库构建。 |
| `src/**/*.test.ts` | 测试，直接用 `node --test` 运行。 |

## 许可证

StarMap Plus 采用 [PolyForm Perimeter License 1.0.1](LICENSE.md)。简单说：任何用途都允许，包括公司内部商业使用、修改和自托管，唯独不允许向他人提供与本软件竞争的产品。Perimeter 不允许的用途，可以另行洽谈商业许可，见 [COMMERCIAL.md](COMMERCIAL.md)。

Perimeter 是源码可见许可，不是 OSI 定义的开源许可，因为它限制了一种使用领域。产品线中真正开源的部分是 MIT 许可的 StarMap Core，本仓库不改变它的许可。

- Required Notice 与和 Core 的关系：[NOTICE.md](NOTICE.md)
- 参与贡献与 CLA：[CONTRIBUTING.md](CONTRIBUTING.md)、[CLA.md](CLA.md)
- 名称与 Logo 政策：[TRADEMARK.md](TRADEMARK.md)
