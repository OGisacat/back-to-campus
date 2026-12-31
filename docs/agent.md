# 一二一校区共建指南

[回到项目首页](../README.md) · [走进校园](https://back-to-campus.acegamers.top/yuss121) · [查看已有问题](https://github.com/OGisacat/back-to-campus/issues)

## 怎么反馈

- **校园复原**　请用[复原与资料表单](https://github.com/OGisacat/back-to-campus/issues/new?template=restoration.yml)，写上年代、楼名、楼层、站位和朝向。照片能确认的内容和个人回忆可以分开写。没有照片也欢迎补充。
- **操作问题和建议**　请用[问题反馈表](https://github.com/OGisacat/back-to-campus/issues/new?template=campus.yml)。写明设备、操作步骤、实际结果和预期。只在夜晚或校庆日出现的问题，请写上当时的场景。
- **带上现场位置**　在漫游里停在有问题的地方，点「反馈」，勾选「附上漫游位置」。这样维护者就能回到你看到的角度。每条反馈可以附一张照片或一段视频。

一条反馈尽量只说一件事。比如「2012 年，初三院子。站在篮球架旁面向敏苑，白柱右边还有一条带扶手的坡道」。附照片或视频前请确认有权使用，遮住人脸、姓名、学号和联系方式，检查录音里是否有隐私信息。账号、密钥或安全问题请按[安全反馈说明](../.github/SECURITY.md)私下联系维护者。

## 在哪里改

| 内容 | 位置 |
| --- | --- |
| 校舍、操场和地形 | [校园](../src/grounds/) · [敏苑及北侧院落](../src/min/) · [教室和室内设施](../src/rooms/) |
| 校外街道和行走路线 | [街区](../src/streets/) · [导览路线](../src/walks/) |
| 行走、碰撞和画面 | [场景与控制](../src/engine/) · [人物](../src/people/) · [声音](../src/audio/) |
| 地图、操作界面和返校榜 | [界面](../src/ui/) · [返校簿](../src/alumni/) |
| 导览图、卡片和纹理 | [素材](../assets/) |
| 复原依据 | [地点和资料来源](../scripts/references.cjs) |
| 自动检查 | [测试目录](../tests/) |

## 提交改动

项目使用 Node.js 20 或更高版本。没有仓库写入权限的贡献者可以先在 GitHub 上 Fork，再把下方命令中的 `OGisacat` 换成自己的账号。从最新的 `main` 新建分支，保留自己未提交的改动。

```sh
git clone https://github.com/OGisacat/back-to-campus.git
cd back-to-campus
git switch -c fix/min-entrance
npm ci
npm run build
```

打开生成的 `offline/云大附中-2012.html` 体验。浏览器测试需要 Chrome。场景改动同时检查外观、通行和地图标记，涉及导览图时再执行 `npm run render-tour` 和 `npm run build`。

| 改动 | 在仓库根目录验证 |
| --- | --- |
| 校舍、道路、门和台阶 | `node tests/scene/indoor-test.cjs`、`node tests/scene/paths-test.cjs` |
| 返校榜和返校卡 | `node tests/browser/field-roll-test.cjs`、`npm run test:homecoming` |
| 开场、移动、视角 | `node tests/browser/startup-test.cjs`、`node tests/browser/controls-test.cjs`、`node tests/browser/desktop-test.cjs` |
| 多处改动 | `npm test` |

只暂存这次修改的文件。以下用敏苑门厅为例。

```sh
git status --short
git add -- src/min/corner-stair.js tests/scene/indoor-test.cjs
git diff --cached --check
git diff --cached --stat
git commit -m "调整敏苑门厅入口并检查通行"
git push -u origin HEAD
```

在 [GitHub 新建 PR](https://github.com/OGisacat/back-to-campus/compare)，目标选 `main`。说明修改缘由、关联问题、复现步骤、已运行的检查和还没确认的地方。画面改动尽量附同一机位、同一时段的前后对照。收到意见后，在同一分支继续提交。

仓库所有者 `OGisacat` 的改动验证通过后可直接合到 `main`。其他协作者从独立分支提 PR，由 `OGisacat` 或 `Zongyao0204` 审阅合并。不要强制推送，也不要覆盖其他人的提交。

## 资料与许可

只提交有权提供的内容。参与贡献前请阅读[项目许可](../LICENSE)。[Three.js](../assets/licenses/Three-License.txt) 与 [Ma Shan Zheng 字体](../assets/fonts/OFL.txt) 各自保留原许可。

不要提交个人返校信息、未获许可的照片、凭据、本地配置或构建产物。请用模拟数据测试登记和反馈，避免写入真实记录。
