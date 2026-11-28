# BiliMash · 宝可梦风精灵捕捉

要是点一下 B 站的视频封面就能遇见精灵，你想带谁一起出发？这个桌面 Chrome 插件参考了《宝可梦》的探索和捕捉玩法。挑个伙伴，点张封面，遇到喜欢的精灵就投出捕获匣试试。

**[下载 v1.0.1 安装 ZIP](https://github.com/wynicetomeetyou/BiliMash-pokemon/releases/download/v1.0.1/BiliMash-pokemon-v1.0.1.zip)** · [观看 B 站展示视频](https://www.bilibili.com/video/BV1WDxk6bEVD/)

## 安装

1. 下载上面的 ZIP 并全部解压。
2. 在桌面 Chrome 打开 `chrome://extensions`，开启「开发者模式」。
3. 点「加载已解压的扩展程序」，选含有 `manifest.json` 的文件夹。
4. 刷新 B 站页面，就可以照着下面的玩法试一局了。 [完整安装说明](安装与操作.md)

## 怎么玩

点「开始探索」，挑一只伙伴出发。点击视频封面遇到精灵后，可以让伙伴行动，也可以试着抓一只。想看看已经碰见过谁，就打开菜单翻图鉴。队伍和恢复设施也在菜单里。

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
