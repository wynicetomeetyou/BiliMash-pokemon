# BiliMash · 宝可梦风精灵捕捉

在 B 站首页和视频搜索里遇见棱镜生物，记录探索结果并挑战站点训练。

[在 B 站观看 BiliMash 展示视频](https://www.bilibili.com/video/BV1WDxk6bEVD/)

## 下载与安装

在本仓库右侧 **Releases** 打开 `v1.0.1`，从 **Assets** 下载 `BiliMash-prism-creatures-v1.0.1.zip`。安装 ZIP 含有扩展及运行素材，解压后即可加载。GitHub 自动生成的 `Source code (zip)` 供开发使用。

桌面 Chrome 120 或更新版本的具体操作见 [安装与操作](安装与操作.md)。

## 怎么玩

点「开始探索」，选初始伙伴。点击视频封面触发遭遇，可指挥伙伴行动或尝试捕捉。菜单内有伙伴队伍、图鉴与恢复设施。

## 从源码构建

使用 Node.js 24 或更新版本，在仓库目录运行以下命令。运行素材在 `extension/`，构建输出为可加载的 `dist/extension`。

```powershell
npm ci
npm run check
npm run build
```

低多边形模型、立绘、音频和视觉效果的源文件与生成工具见 `tools/`。

## 许可证

项目原创代码、美术、模型和合成音频采用 MIT，署名 `BiliMash contributors`。第三方代码、工具图标与依赖按其原许可提供。本项目为面向 B 站网页的非官方扩展。 [项目许可证](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
