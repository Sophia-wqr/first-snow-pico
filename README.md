# 白色平安夜

抱起白鹿，用十一颗雪球敲响圣诞旋律，给山那边的孩子送去第一场雪。

**V1.3.2 · PICO Space Pro · Android Spatial**  
安卓包名 `art.firstsnow.noel`，内部版本号 `10302`。本分支供 PICO Vibe Lab 从完整工程云端构建。作品编号 `7720717809717657600`。

## 安装和体验

在头显的 Vibe Lab 搜索「白色平安夜」，核对名称和版本。平台完成打包、审核并开放分发后，从作品页选择「获取」。如果页面只显示 GitHub，暂不能从该页直接安装本版。旧版的独立安装包与本次平台构建分开保存。

启动前请坐稳，给双手留出活动空间。默认使用标准飞行，也可在开场点「标准飞行」切换到「舒缓飞行」。两条路线各约 48 秒，舒缓路线在山口上方留出更大间距。

1. 用手势时可在开场选择「开启手势」，允许系统跟踪双手。也可直接使用手柄。选「走进雪夜」。
2. 面向雪地上的白鹿，拇指与食指捏合并向上提。手柄可对准它持续按住扳机。松手，跟随发亮的蹄印。
3. 瞄准金光，捏合或扣下扳机，再向前松开。投中十一颗雪球，听完整段旋律。
4. 长按约一秒召风。要试吹气，可按提示申请麦克风权限。拒绝后仍可长按通关。拆开礼盒、读信，戴上红手套后登车。
5. 看见屋顶后，向两侧撒出至少三捧雪。到窗前时捏住小雪人，向孩子伸手并松开。
6. 结尾选择「再下一场雪」返回开场，或选择「退出」。

## 构建

使用 JDK 21、Android SDK 35（Build Tools 35.0.0）和随仓库提供的 Gradle Wrapper 8.13。Android Gradle Plugin 8.13.2、Kotlin 2.1.20、PICO Spatial BOM 6.3.4。依赖仓库在 `settings.gradle.kts` 中声明。将 `ANDROID_HOME` 指向本机 Android SDK，在本分支根目录执行以下命令。

```sh
./gradlew testDebugUnitTest
./gradlew assembleRelease
```

- 云端输入为本分支完整源码，含 Gradle Wrapper、模型、动作采样和音频。构建后生成 `app/build/outputs/apk/release/app-release-unsigned.apk`，仅含 arm64-v8a。未签名产物不能直接安装。正式分发签名由平台处理。
- 开发者需要并排测试时执行 `./gradlew assembleDebug`。安装 `adb install -r app/build/outputs/apk/debug/app-debug.apk`，其包名为 `art.firstsnow.noel.spatialtest`。调试输入回放仅在 debug 源集，正式版使用实时输入。
- 如果设备上已经侧载同包名版本，请先核对签名。签名不同会阻止覆盖安装。不要为了测试删除已有安装与存档。
- 相机、网格和运动都由原生 Stage 运行。工程不依赖外部游戏编辑器。上架截图和视频由创作平台单独保存。构建本身无需这些文件、平台账号或私钥。

## 版本边界

白色平安夜 V1.3.1 为原参赛记录，本分支单独维护 V1.3.2 的平台适配。原参赛源码提交为 [5142f9f02189ecd541e0186604c2b582133970a9](https://github.com/Sophia-wqr/first-snow-pico/commit/5142f9f02189ecd541e0186604c2b582133970a9)。保留[原参赛版 V1.3.1 APK](https://github.com/Sophia-wqr/first-snow-pico/releases/download/v1.3.1/FirstSnow-PICO-V1.3.1.apk) 供版本追溯。旧版 APK 与本分支的云端构建版本不同。

本版保留暗夜寻鹿、十一颗雪球显树、礼盒、雪橇送雪和窗前赠礼。为减少山口近处模型对视野的遮挡，调整了舒缓路线的局部高度。保留飞行时长。模拟器无法替代真机的手部遮挡、麦克风与舒适度验证。
