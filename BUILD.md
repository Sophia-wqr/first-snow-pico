# 白色平安夜 · V1.3.1 构建说明

## 1　工具和依赖

构建验证使用 macOS、Godot 4.7.1 stable、JDK 21、Android SDK Platform 35、Build Tools 37.0.0、Python 3、bash 与 unzip。准备好工具后，原生构建无需 Node、Blender、Gradle、第三方服务或网络。

可把「FirstSnow-Android离线构建依赖.zip」解压到仓库根目录。解压后为 xr-kit/android_release.apk、xr-kit/inspect/pico.aar 和 xr-kit/inspect/loader.aar。不要安装里面的引擎模板。执行 `python3 prepare.py` 可核对三份文件的 SHA-256。

也可以从下列上游渠道取得配套版本，下载后用下方命令自行提取。上游归档可能很大。

1. [Godot 4.7.1 标准导出模板](https://github.com/godotengine/godot-builds/releases/tag/4.7.1-stable) 中的 Godot_v4.7.1-stable_export_templates.tpz
2. [Godot OpenXR Vendors 5.2.1](https://github.com/GodotVR/godot_openxr_vendors/releases/download/5.2.1-stable/godotopenxrvendorsaddon.zip) 中的 PICO release AAR
3. [Khronos OpenXR Loader 1.1.53](https://repo.maven.apache.org/maven2/org/khronos/openxr/openxr_loader_for_android/1.1.53/openxr_loader_for_android-1.1.53.aar)

```bash
python3 prepare.py Godot_v4.7.1-stable_export_templates.tpz godotopenxrvendorsaddon.zip openxr_loader_for_android-1.1.53.aar
```

## 2　原生包

将环境变量指向本机已安装的工具，再在仓库根目录运行构建。构建只需要仓库内的原生源文件、三份已核验的公开依赖和本节工具。

```bash
export JAVA_HOME="$(/usr/libexec/java_home -v 21)"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export GODOT="/Applications/Godot.app/Contents/MacOS/Godot"
bash build.sh
```

如果 JDK 位于 PICO 专用目录，请直接把 JAVA_HOME 指向该 JDK 的 Contents/Home。可用 BUILD_TOOLS 指定其他本机目录，用 XR_KIT 指定三个依赖文件所在的根目录。使用 Linux 时可将 GODOT 指向对应版本的 Godot 可执行文件。

输出在 snowxr/runtime/firstsnow.apk。脚本先处理资源和剧情、手势回归，再用 Android 工具链接 PICO 的 OpenXR 原生库，生成 arm64 release 包，最后执行 APK 验签与 16 KB 对齐校验。AndroidManifest.xml 含头显入口与可选权限。编辑器普通导出缺少本项目打包步骤，送测请使用本脚本产物。

首次构建会在私有 signing 目录生成此副本自己的签名密钥和随机密码。更新已安装版本时必须使用同一密钥。保留原先交付包签名时，需由持有原始签名的开发者把 SNOW_KEYS 指向原来本机的独立目录。签名目录不随源码分享，不要把密钥或密码提交给源码仓库。重建包因签名、导入缓存等不同，二进制摘要可能有差异。

### PICO 适配

`snowxr/pack/AndroidManifest.xml` 指定沉浸式启动、手势、手柄和可选录音权限。单层启动图和轮廓在 `snowxr/pack/pico-res`，由 PICO 官方工具在 Godot Android 模板副本上生成。已将资源随源码提交，重建不需要再次生成。`launcher.py` 使用 AAPT2 把图标、两组图层资源与模板资源表合并，保留原始引擎资源编号，遇到冲突时停止。

产物在安装时显示为「白色平安夜」，版本名 V1.3.1、版本号 10301。使用同一密钥和已记录的依赖离线重建，逐字节比对已通过。自建签名会改变最终的文件摘要。可用下列命令核对。

```sh
shasum -a 256 snowxr/runtime/firstsnow.apk
apksigner verify --verbose snowxr/runtime/firstsnow.apk
aapt2 dump badging snowxr/runtime/firstsnow.apk
zipalign -c -P 16 4 snowxr/runtime/firstsnow.apk
```

## 3　测试

```bash
cd snowxr
"$GODOT" --path play --xr-mode off --resolution 1280x800
"$GODOT" --headless --path play --xr-mode off --script ../pack/gestures.gd
"$GODOT" --headless --path play --xr-mode off --script ../pack/through.gd
"$GODOT" --headless --path play --xr-mode off --script ../pack/hands_full.gd
"$GODOT" --headless --path play --xr-mode off --script ../pack/embrace.gd
"$GODOT" --path play --xr-mode off --resolution 1440x900 --script ../pack/anatomy.gd
```

用鼠标按住小鹿上拖，按下再松开发球，长按 B 召风。关卡回归会验证过早松手、投偏、11 个命中、吹雪、信件、起飞、提前撒雪不计入、窗前等待、抓取与递出小雪人、重玩。手势回归使用合成关节和音频样本。模拟器与这些测试不能代替真机的手势精度、追踪延迟、空间声像和舒适度检查。

## 4　可选的重新制作

已随工程打包的网格及音频可直接用来构建。只有编辑模型、动作与配乐后才需重新烘焙。用 `npm ci` 安装网页依赖。浏览器测试和文字排版需要本机 Chrome，文字烘焙采用宋体。美术源工程使用 Blender 5.2。下面命令从仓库根目录开始。

```bash
cd firstsnow
node workbench.mjs
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup -t 4 --python-exit-code 2 --python atelier.py -- --preview
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup -t 4 --python-exit-code 2 --python mittens.py
node bake.mjs
node cards.mjs
cd ../snowxr
"$GODOT" --headless --path play --xr-mode off --script ../pack/mesh.gd
python3 pack/sky.py
cd ..
bash build.sh
```

音效重做需要 NumPy 和 FFmpeg。进入 firstsnow/audio，依次运行 foley.py、music.py、calls.py，再把生成的 WAV 和 MP3 复制到 snowxr/play/sound 对应位置。网页重新打包时会自动内嵌音频。可在 firstsnow 中执行 `node build.mjs --qa` 后用 `node story-check.mjs`、`node xr-check.mjs`、`node journey-xr.mjs` 和 `node breath-test.mjs` 验证网页交互。

## 5　核对参赛版本

在 Git 工作副本根目录执行 `git rev-parse HEAD` 获取当前完整提交号，执行 `git status --porcelain` 排查本地修改。Git 提交号对应整份源码，安装包 SHA-256 对应送测二进制，两者应分别核对。仅下载解压源码快照无法恢复 Git 历史。

| 送测项 | 取值 |
| --- | --- |
| 包名 | art.firstsnow.noel |
| ABI | arm64-v8a |
| Android API | minSdk 29，targetSdk 35 |
| 源码目录 | snowxr/play |
| 构建脚本 | build.sh |
| 安装包 SHA-256 | `98f378109faa71cd209860037510c5f603a4cd38ee0af6d72b26d1b7b149b4d3` |
