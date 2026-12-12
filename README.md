# Yuanhome · 湖畔小屋

[进入湖畔小屋](https://yueyuanh.github.io/Yuanhome/) · [四幕预览](preview.jpg)

![从湖景拉远到书桌的连续镜头](camera.jpg)

双击 `index.html` 即可浏览。网站有四幕，分别是首页、日常、手记和联系。日常与手记沿用旧网址的 `#works` 和 `#about`，以兼容原链接。

四幕共用同一个 Three.js 场景。首页的湖景印在唱机后方立着的唱片封套上。进入日常时，镜头从湖景拉远，露出封套、唱机和桌面。手记和联系分别对应桌上的绿皮本和火漆信封。顶部标签与屏幕两侧箭头控制镜头切换。查看 `camera.jpg` 可预览拉远过程，`preview.jpg` 展示四幕全景。

## 在湖边

首页可放飞纸飞机、摸猫，从红屋走进日常。音乐手动开启。四季按钮旁的循环键每 12 秒换季，开启随机音乐。

## 窗边听歌

- 拖动空白处环视，滚轮缩放，双击空白处回到初始距离。手机竖屏横拖可看到桌子两边。
- 按唱机或音箱播放、暂停。沿唱片圆周拖动调整进度，顺时针快进，逆时针回退。横拖封套换歌，底部也有播放器。
- 轻点立着的封套返回湖边。按台灯开关灯光，拖动杯子或笔，点绿色笔记本进入手记，点火漆信封进入联系页。

## 四季手记

- 纸张正反面分别绘制。点击左页或右页、抓住纸页横拖、按左右键或用底部箭头翻页。拖动距离不足会回弹。
- 竖屏用单页排版。向左滑到下一页，向右滑到上一页。书本底部的箭头负责翻页，屏幕两侧的箭头负责切换场景。
- 页面中的五篇短文为配合原画、四季歌单拟写的文学小品。可在 `life.js` 顶部的 `entries` 中修改正文和配曲名称。

## 联系和兼容

联系页可以复制地址和草稿，通过 `mailto` 打开本机邮件应用，需在邮件应用中确认发送。刷新网页会清空草稿。若浏览器缺少 WebGL 2，仍可操作播放器和阅读文字。系统开启减少动态效果后，翻页时长会缩短，唱盘自动转动与跟随视角停用。

## 音乐

手动切歌时，两首曲目交叉淡化约 1.55 秒。自动接续时约 1.75 秒。播放、暂停也有短渐变。浏览器直接打开本地文件时使用媒体元素的音量控制，通过网站访问时优先使用 Web Audio。

网页播放的是 `assets/audio/01.mp3` 至 `10.mp3`，整首综合响度统一到约 −17 LUFS。不同乐曲的前奏和安静段落仍保留各自的强弱变化。替换音乐时，同步更新 `app.js` 的歌单、按歌单顺序编号的网页副本及 `scripts/loudness.json` 中的文件映射和实测值。清单中的 `source` 路径相对于本地归档目录 `archive/`。

## 维护

| 文件 | 内容 |
| --- | --- |
| `index.html`、`styles.css` | 场景结构、导航、全站控制和移动端样式 |
| `app.js` | 路由、歌单、四季切换、联系功能 |
| `world.js` | 封套插画中的纸飞机、草叶、湖面和蒲公英 |
| `life.js` | 共用的 Three.js 场景、光影、相机路径、物体交互、手记正文和纸张形变 |
| `assets/site/views.js` | 五张插画的内嵌纹理，支持本地文件方式打开 |
| `assets/vendor/` | Three.js r180 本地包和 MIT 许可 |
| `scripts/selfcheck.py` | 检查 ID、引用和文件，若找到 Node 也会校验 JS 语法 |

## 构建与发布

源码在 `main`，GitHub Pages 从 `gh/yuanhome` 分支的根目录发布。所有资源使用相对路径，可直接部署在 `/Yuanhome/` 下。本地的 `archive/`、`backups/`、`dist/` 和 ZIP 文件由 Git 忽略。

使用 Python 3.9 或更高版本，无需安装 Python 依赖。运行 `python scripts/selfcheck.py --dist` 生成静态文件，改用 `--pack` 可同时生成 `Yuanhome.zip`。每次构建会重新生成整个 `dist/`，请在源码中修改内容。

在 `main` 提交修改后运行以下命令。新克隆的仓库首次发布前，先运行一次 `git branch --track gh/yuanhome origin/gh/yuanhome` 建立本地发布分支。

```sh
git pull --ff-only origin main
git fetch origin gh/yuanhome:gh/yuanhome
python scripts/selfcheck.py --branch
git push origin main
git push origin gh/yuanhome
```

`--branch` 会校验并构建站点，再把 `dist/` 内的文件写入本地发布分支，保留发布历史和当前工作区。推送后可在 [Pages 设置](https://github.com/Yueyuanh/Yuanhome/settings/pages) 检查部署结果。
