# 层间 · Shelf Planner

用 Three.js 模拟收纳架上的盒子和正面帘子。下载 [index.html](./index.html) 后用支持 WebGL 2 的浏览器打开，无需联网。

1. 在柜型库选择 IKEA LERBERG 或定制四层柜。先用「校准层板」填写实测净宽、净深和净高。
2. 选择单层的盒型、列数和叠放层数，可自动均分或输入现成盒子的外尺寸。单箱默认占满净高，实际取放可留出 2 cm。
3. 预览正面帘子，调整褶量和开合。勒伯格按斜面估算帘长，定制柜按垂直高度估算。
4. 查看采购清单。网页版支持下载文本，小红书版可截图保存。

初始净尺寸和帘长是规划参考，购买前请实测。定制柜预设按可用宽 95、深 50 cm 计算。承重和堆叠要求以对应产品说明为准。本项目与宜家无隶属关系。

## 本地构建

需要 Node.js 20+、npm 和 zip。执行以下命令生成单文件网页版和小红书离线包。

```sh
npm ci
npm run build
unzip -t shelf-planner.zip
```

源码位于 app.js、template.html 和 storage.js。build.mjs 使用 esbuild 将 Three.js 打包到本地。第三方许可见 THREE-LICENSE.txt。

小红书 ZIP 根目录含 index.html 和 app.js。容器版优先使用平台 Storage，无法使用时仅保留当前会话。提交前请在创服平台模拟器、Android 和 iOS 真机验证同一包。
