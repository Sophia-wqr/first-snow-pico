# [⬇ 下载《白色平安夜》APK](https://github.com/Sophia-wqr/first-snow-pico/releases/download/v1.3.1/FirstSnow-PICO-V1.3.1.apk)

**PICO Space Pro　·　V1.3.1　·　61.2 MB**

无需登录 GitHub。点击上方标题即可下载签名安装包。

**[备用下载 APK](https://raw.githubusercontent.com/Sophia-wqr/first-snow-pico/main/FirstSnow-PICO-V1.3.1.apk)**　·　[查看发布页](https://github.com/Sophia-wqr/first-snow-pico/releases/tag/v1.3.1)　·　[手势和手柄操作](#安装及体验)

## 下载与安装

两个下载入口提供同一份安装包（arm64-v8a，61,197,080 字节）。下载后，通过 PICO 开发者工具将 APK 安装到头显，在应用库打开「白色平安夜」。

此安装包对应[参赛源码 5142f9f0](https://github.com/Sophia-wqr/first-snow-pico/commit/5142f9f02189ecd541e0186604c2b582133970a9)。仓库根目录的 [FirstSnow-PICO-V1.3.1.apk](./FirstSnow-PICO-V1.3.1.apk) 与送测文件「白色平安夜.apk」内容相同。

## 白色平安夜

**初雪之城　·　PICO Space Program 2026 中国区开发者大赛**

平安夜，山那边的孩子给圣诞老人写了一封信。他们从没见过雪，想知道雪落在手里是什么感觉。你遇见了一只小白鹿，而能把这场雪带过山的，也许正是你。

| 参赛信息 | 取值 |
| --- | --- |
| 作品名 | 白色平安夜 |
| 副标题 | 初雪之城 |
| 体验 | 单人、坐姿、可重复体验的沉浸式叙事游戏，约 3–5 分钟 |
| 方向 | 沉浸内容创作 |
| 引擎 | Godot 4.7.1 stable、OpenXR、Godot OpenXR Vendors 5.2.1 的 PICO 插件 |
| 设备 | PICO Space Pro，arm64-v8a，支持手势与手柄，麦克风可选 |
| 版本 | V1.3.1（10301），包名 `art.firstsnow.noel` |
| 送测文件 | 白色平安夜.apk |
| APK SHA-256 | `98f378109faa71cd209860037510c5f603a4cd38ee0af6d72b26d1b7b149b4d3` |

## 安装及体验

取与此源码对应的签名 APK，核对上面的 SHA-256。通过 PICO 开发者工具在目标设备安装，启动「白色平安夜」。无需账号、网络、付费或外接追踪器。已装旧版时，只有签名一致、版本号允许时才能覆盖。没有匹配签名时先换一台空闲测试设备。

坐稳并留出双手伸展的空间。开场看向星星可切换标准或舒缓飞行。使用手柄可以走完全程。没有启用手势时，按画面提示看向手套，在系统中自行选择权限。

| 场景 | 手势 | 手柄 |
| --- | --- | --- |
| 雪地上的白鹿 | 捏合进入，朝小鹿捏住拇指和食指，向上轻提一掌，抱住后松开 | 对准小鹿，按住扳机上抬，松开 |
| 林间 | 跟着蹄印到空地，握住雪，朝金光挥手、张开 | 按住扳机，对准金光后松开 |
| 听见第十一声 | 轻捏，允许使用麦克风后吹气。也可握住等风来 | 长按扳机召风，或短按启用可选的吹气 |
| 树下与信纸 | 打开礼物，读信、低头看双手，依次捏合再松开 | 按提示短按扳机，读信后登车 |
| 越过山口 | 等飞过山口，把雪从车厢里向两边屋顶撒出去，至少三次 | 朝街区按下并松开扳机，交替照亮两岸 |
| 孩子的窗前 | 捏住车厢右侧的小雪人，移向左侧窗台后放开 | 对准小雪人，按住扳机拖至窗口，松开 |

过早投掷不会消耗送雪次数，投偏可以继续。结尾按提示重新开始。系统返回键在剧情中回到开场，在开场退出。不适时可随时退出，切换为舒缓模式再体验。头显会播放风声、铃声和雪橇飞行段的节拍，请把音量调至舒适水平。

## 构建

1. 按 [BUILD.md](BUILD.md) 获取三份公开的引擎依赖，执行 `python3 prepare.py` 核对版本和内容。
2. 在仓库根目录执行 `bash build.sh`。标准产物位于 `snowxr/runtime/firstsnow.apk`，交付时仅改文件名。发布签名保存在仓库之外，自建测试包的证书将不同。
3. 验证提交用 `git rev-parse HEAD` 和 `git status --porcelain`。仓库涵盖原生源文件、导出配置、打包脚本及构建所需的预烘焙资源。原生主工程在 [snowxr/play/project.godot](snowxr/play/project.godot)，不会调用 Unity 或 Android Spatial 云构建。无需安装 Blender 或 Node 来制作 Android 包。

| 开发与核对 | 路径 |
| --- | --- |
| 剧情、弹道、交互与飞行 | [night.gd](snowxr/play/script/night.gd) |
| 关节、手柄和追踪恢复 | [tracking.gd](snowxr/play/script/tracking.gd) |
| 鹿、雪、窗与街区光照 | [stage.gd](snowxr/play/script/stage.gd) |
| 阅读、吹气、音效与配乐 | [脚本](snowxr/play/script/) |
| 材质 | [着色器](snowxr/play/fx/) |
| 环境、图标、Android 打包与测试 | [pack](snowxr/pack/) |
| 白鹿、雪橇与窗景 | [atelier.blend](firstsnow/art/atelier.blend) |
| 掌心、手背与手指姿态 | [mittens.blend](firstsnow/art/mittens.blend) |
| 创作记录 | [Blender 制作提示词](firstsnow/Blender制作提示词.md) |

网页版供电脑预演。在仓库根目录执行 `npm ci`，进入 `firstsnow` 执行 `node build.mjs`，然后打开 `dist/白色平安夜.html`。赛事安装和测试以原生 APK 为准。

## 创作与隐私

创作者确定情节、动作顺序、视觉取舍与声音节奏。使用 OpenAI Codex（GPT-6）辅助实现游戏逻辑、模型脚本、程序化配乐与测试，用 PICO CLI 执行安装和模拟器验证。采用《Jingle Bells》传统旋律的片段，配乐、音色与拟音由项目脚本合成。第三方组件声明见 [运行库](snowxr/play/THIRD_PARTY_NOTICES.txt) 与 [开发依赖](licenses/)。

手部追踪和麦克风依系统可用性和用户授权启用。吹气仅在本地短时分析输入。游戏不会保存或上传音频，无需网络权限。手势和麦克风均可改用手柄操作。
