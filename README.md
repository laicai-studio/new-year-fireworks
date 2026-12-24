# 零点烟花 · 2027 跨年倒计时 🎆

从 10 数到 1，等江面上的烟花铺满电视屏幕，和家人朋友拍下新年的第一张合影。<br>
A customizable New Year countdown with fireworks, music and a final frame that stays on screen for photos.

**[✨ 在线定制 Live Demo](https://laicai-studio.github.io/new-year-fireworks/)　·　[🎬 直接拿成片 · 6 款 1080p 视频](https://pan.quark.cn/s/a853aa03da03)　·　[下载完整版网页 ZIP](https://github.com/laicai-studio/new-year-fireworks/archive/refs/heads/main.zip)**

[![江畔烟花与香槟金 2027，片尾写着「新年快乐」。点击在线定制。](./assets/poster.jpg)](https://laicai-studio.github.io/new-year-fireworks/)

## 想直接投屏

打开 [夸克网盘](https://pan.quark.cn/s/a853aa03da03)，无需提取码。6 条视频都是独立的横屏 MP4，选一条下载即可。第一次用，推荐 **01 香槟金 · 大数字倒数**，隔着客厅也能跟着数。

| 倒计时 | 香槟金 | 经典翻页 | 画面 |
| --- | :---: | :---: | --- |
| 大数字倒数 | 01 | 04 | 从 10 数到 1，数字消失后放烟花 |
| 跨年时钟 | 02 | 05 | 从 23:59:50 走到 00:00:00 |
| 剩余时间时钟 | 03 | 06 | 从 00:00:10 倒数到 00:00:00 |

成片按 2027 年制作，片尾祝福是「新年快乐」。视频不会自动对时。建议提前试投，确认电视的画面和声音延迟。想让画面停在烟花盛开的瞬间，推荐用下面的网页版。

## 想自己设置

直接打开 [在线完整版](https://laicai-studio.github.io/new-year-fireworks/)，也可以下载并解压 ZIP，双击 `index.html`。推荐使用桌面版 Chrome。网页内置音乐、字体和烟花素材，单独保存这一个 HTML 文件也能离线使用。

1. **画面**　选择年份、香槟金或经典翻页、倒计时模式。可从 16 条寄语中选一句，或写下自己的祝福。点「预览片尾动画」看效果。
2. **时长**　倒计时可设为 1 到 600 秒。烟花时长、年份出场时间也能调整。时钟模式可以设置归零后的停留和间隔。
3. **声音**　分别调整背景音乐、钟声和烟花音效。想保留现场的倒数声，可以只关掉钟声。

提前试播用「从头全屏播放」。跨年当晚点「按本机时间跨年」，网页会按设备当地时间，在所选年份的元旦零点完成倒数。请保持页面在前台，设备不要休眠。

默认停在最后一帧，方便合影。右下角的浅色定制标识只在片尾短暂出现，合影定格前会淡出。可在「画面」里切换。

## 保存和导出

- **另存网页** 会把当前设置和素材一起保存到新的离线 HTML 文件。
- **导出视频** 会实时录制画面和声音。导出期间请勿切换标签页，文件格式取决于浏览器支持的编码器，可能是 MP4 或 WebM。
- **相机按钮** 可将当前画面保存为 JPG。

## 修改源码

`src/template.html` 包含布局和样式，`src/app.js` 负责动画、声音、定时与导出。修改后在项目根目录运行 `python3 build.py`，再刷新网页即可。构建仅使用 Python 标准库，从现有的 `index.html` 读取内嵌素材，请保留这个文件。`src/wishes.json` 的预设顺序与内嵌字图对应，自用寄语建议在网页中直接填写。

## 作者和素材

由 [来财 · Laicai](https://github.com/laicai-studio) 制作。另一个节日项目是 [松林初雪 · Pine Christmas Tree](https://github.com/laicai-studio/pine-christmas-tree)。

字体使用 Montserrat、Sriracha 和思源宋体系列的 Noto Serif SC，许可见 [licenses](./licenses)。烟花音效混入了 [Rudmer_Rotteveel](https://freesound.org/people/Rudmer_Rotteveel/sounds/336008/)、[johnnyguitar01](https://freesound.org/people/johnnyguitar01/sounds/422079/) 和 [Heigh-hoo](https://freesound.org/people/Heigh-hoo/sounds/21410/) 的 CC0 录音。
