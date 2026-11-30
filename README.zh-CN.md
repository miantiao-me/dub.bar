[English](README.md) | 简体中文

# Dub 看板（Metrix.Bar）

在 [Metrix.Bar](https://metrix.bar/) 菜单栏与桌面小组件中随时查看 [Dub](https://dub.co/) 链接的点击、潜在客户、销售与收入数据，并一键缩短剪贴板中的链接。

|                                                                                                                        看板                                                                                                                         |                                                                                                                       大号小组件                                                                                                                        |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/overview-zh-dark.webp" /><source media="(prefers-color-scheme: light)" srcset="docs/overview-zh-light.webp" /><img alt="Dub 看板" src="docs/overview-zh-light.webp" /></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/widget-zh-dark.webp" /><source media="(prefers-color-scheme: light)" srcset="docs/widget-zh-light.webp" /><img alt="Dub 大号桌面小组件" src="docs/widget-zh-light.webp" /></picture> |

## 可以帮你做什么

- **菜单栏常驻 24 小时点击量**：随时查看过去 24 小时的链接点击总数，右键快速打开面板或刷新。
- **一键缩短并复制链接**：复制长链接后打开面板即可自动预填，点一下按钮或按回车即可在自定义域名（未填时默认 `dub.sh`）下生成短链并复制回剪贴板；已是当前生效短链域名下的链接会直接复制而不重复创建。
- **掌握点击、转化与热门排行**：支持在 `24H`、`7D`、`30D`、`90D` 之间快速切换（`Cmd/Ctrl+1`–`4`），对比点击、潜在客户、销售、收入、潜客转化率与销售转化率的环比变化，并浏览热门链接、引荐来源和国家/地区。
- **桌面小组件**：在 macOS、Windows 与 Linux 上添加小、中、大尺寸系统小组件，复用面板的统计周期、趋势图和热门链接排行。

## 安装与连接

1. 需要 **Metrix.Bar 0.2.0+** 与支持分析接口的 Dub 账号（**Dub Pro** 或更高套餐）。下载 [dub.bar](dist/dub.bar?raw=1) 并导入 [Metrix.Bar](https://metrix.bar/)。
2. 打开 Metrix.Bar 中的看板设置并填写：
   - **API 密钥**：在 [Dub 设置](https://app.dub.co/settings/tokens)中创建密钥（安全保存在系统钥匙串中）。
   - **域名**（可选）：填写后仅统计该域名的分析数据，并在该域名下创建短链；留空则统计全部链接，新建短链默认使用 `dub.sh`。

## 设置项

| 设置项       | 默认值 | 说明                                                                |
| ------------ | ------ | ------------------------------------------------------------------- |
| **API 密钥** | _必填_ | Dub API 令牌，保存在系统钥匙串（分析接口需要 Dub Pro 或更高套餐）   |
| **域名**     | _可选_ | 仅统计此域名的数据并在此域名下创建链接（留空时新链接使用 `dub.sh`） |

## 隐私与权限

- **密钥仅存本地**：API 密钥保存在系统钥匙串中，仅发送至 `https://api.dub.co`，并在展示服务端错误时自动脱敏。
- **网络范围**：仅连接 `https://api.dub.co` 与 `https://esm.sh`（供 Metrix.Bar 缓存运行时依赖）。
- **剪贴板**：展开面板时读取剪贴板以自动预填 HTTP(S) 链接，点击缩链按钮后将短链写回剪贴板。

## 开发

```sh
pnpm install
pnpm check
pnpm test
pnpm build
```

构建产物输出至 `dist/dub.bar`。

## 许可证

[Apache-2.0](LICENSE)。
