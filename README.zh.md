<p align="center"><a href="README.md">English</a> · <b>简体中文</b></p>

# StarMap Plus

[StarMap](https://github.com/b532459418-lab/StarMap)（开源、本地优先的个人世界图谱与 3D 世界地图）的源码可见高级能力层。

StarMap 产品线分三层，Plus 是中间那层：

| 版本 | 许可 | 仓库 |
| --- | --- | --- |
| **StarMap**（Core / 社区版） | MIT | [b532459418-lab/StarMap](https://github.com/b532459418-lab/StarMap) |
| **StarMap Plus**（本仓库） | [PolyForm Perimeter 1.0.1](LICENSE.md) + [商业许可](COMMERCIAL.md) | [b532459418-lab/StarMap-Plus](https://github.com/b532459418-lab/StarMap-Plus) |
| **StarMap Cloud** | 私有 | 不公开 |

Core 本身就是完整产品。Plus 加的是“更省事、更智能”的部分，仍然在用户本机运行；联网服务放在 Cloud。

## 当前状态

`0.1.0` 是一个**能跑的骨架**：扩展模型、注册表、一个占位扩展、测试、开发预览页和全部法律文件。它还没有产品功能，也还不依赖 StarMap Core：Core 的 World Graph Core Model RFC 尚未定稿，所以 Plus 目前只通过 `src/host.ts` 里很小的 `PlusHost` 接口与 Core 对话。等 Core 发布 `@starmap/core`，这个接口会换成真正的 Adapter 与 Layer API。

## 以后会放在这里的能力

- **高级本地 AI**：例如把一批照片自动整理成一段 Journey，自动识别地点、人物、事件。
- **跨图层智能**：把旅行、电影、音乐、地点、人物关联起来。
- **语义搜索**与基于 embedding 的检索。
- **AI 推荐**：下一批想去的地方。
- **高级可视化**：Story Mode、时间线影片、年度地图自动生成、图谱可视化。

**不会**放在这里的：用户不注册、不联网就该能在本地完成个人世界图谱的任何能力，这些进 Core（MIT）。账号、同步、分享、托管进 Cloud。

## 快速开始

需要 Node.js 24 及以上和 npm。

```powershell
git clone https://github.com/b532459418-lab/StarMap-Plus.git
cd StarMap-Plus
npm ci
npm run dev
```

打开 `http://127.0.0.1:5175/`。开发预览页会列出已注册的扩展，并可以对着一个假的 host 激活它们，用来验证生命周期。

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
| `src/extensions/` | 扩展。`hello.ts` 是验证生命周期的占位扩展。 |
| `src/index.ts` | `@starmap/plus` 包的公开入口。 |
| `src/dev/` | React 开发预览页，不进入库构建。 |
| `src/**/*.test.ts` | 测试，直接用 `node --test` 运行。 |

## 许可证

StarMap Plus 采用 [PolyForm Perimeter License 1.0.1](LICENSE.md)。简单说：任何用途都允许，包括公司内部商业使用、修改和自托管，唯独不允许向他人提供与本软件竞争的产品。Perimeter 不允许的用途，可以另行洽谈商业许可，见 [COMMERCIAL.md](COMMERCIAL.md)。

Perimeter 是源码可见许可，不是 OSI 定义的开源许可，因为它限制了一种使用领域。产品线中真正开源的部分是 MIT 许可的 StarMap Core，本仓库不改变它的许可。

- Required Notice 与和 Core 的关系：[NOTICE.md](NOTICE.md)
- 参与贡献与 CLA：[CONTRIBUTING.md](CONTRIBUTING.md)、[CLA.md](CLA.md)
- 名称与 Logo 政策：[TRADEMARK.md](TRADEMARK.md)
