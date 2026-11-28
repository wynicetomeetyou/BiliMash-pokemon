# BiliMash · 宝可梦风精灵捕捉

要是点一下 B 站的视频封面就能遇见宝可梦，你想带谁一起出发？选个初始伙伴，去首页或搜索结果里看看今天会遇见谁。

**[下载原样安装 ZIP（v0.4.2）](https://github.com/wynicetomeetyou/BiliMash-pokemon/releases/download/v0.4.2-original/BiliMash-pokemon-v0.4.2.zip)** · [观看 B 站展示视频](https://www.bilibili.com/video/BV1WDxk6bEVD/)

## 安装

1. 下载上面的 ZIP 并全部解压。
2. 在桌面 Chrome 地址栏打开 `chrome://extensions`，开启「开发者模式」。
3. 点「加载已解压的扩展程序」，选直接含有 `manifest.json` 的文件夹。
4. 打开或刷新 B 站。

## 怎么玩

打开 B 站首页或视频搜索，点「开始冒险」，选一只初始伙伴。点视频封面就有机会遇敌。想捕捉就试着投球，也可以用招式或打开背包。队伍、图鉴和宝可梦中心都在菜单里。

## 从源码构建

下面的步骤用于构建本仓库的 v1.0.1 源码。如果你想玩原样版，直接用上面的安装 ZIP。

使用 Node.js 24 或更新版本，在仓库目录运行以下命令。运行素材在 `extension/`，构建输出为可加载的 `dist/extension`。

```powershell
npm ci
npm run check
npm run build
```

低多边形模型、立绘、音频和视觉效果的源文件与生成工具见 `tools/`。

## 许可证

项目原创代码、美术、模型和合成音频采用 MIT，署名 `BiliMash contributors`。第三方代码、工具图标与依赖按其原许可提供。本项目为面向 B 站网页的非官方扩展。 [项目许可证](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
