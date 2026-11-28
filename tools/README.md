# 宝可梦风精灵捕捉素材工具

`prism_geometry.py` 保存 12 种生物的原始几何设计、材质、动作和立绘视角。`make-assets.py` 另外绘制背景、标记、道具和特效，使用自行编写的音符序列和合成波形生成声音。素材与生成脚本使用项目根目录的许可证。

安装 Python 3.10 或更高版本和 Pillow 10 或更高版本后，在项目目录运行以下命令可重新生成。生成结果位于 `extension/assets/` 和 `extension/icons/`。

```powershell
python -m pip install Pillow
python -B tools/make-assets.py
node tools/verify-assets.mjs
```

Chrome 加载时直接读取仓库内已生成的图像、模型和 WAV 文件。
