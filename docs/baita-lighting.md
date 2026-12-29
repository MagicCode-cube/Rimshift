# 白塔中学 · 场景渲染与验收

完整解压后用桌面 Edge 或 Chrome 打开根目录的 `index.html`。点击「切换地图」，选择「白塔中学」和「晴天下午」，进入「自由练习」。在设置里选高画质并开启阴影。黄昏沿用原来的独立预设。主菜单的地图卡片和选场俯视图由游戏实机导出。

## 观察位置

| 站位 | 建议观察 |
| --- | --- |
| 01 场北篮，罚球线 | 方正楼瓦檐、空调支架、窗洞和浮雕墙，铁网外绿篱 |
| 04 场北篮，三分线至篮下 | 图书馆双列凹廊、台阶、篮板倒影、篮圈、护垫缝线与涂层磨损 |
| 07 场北篮，左侧 | 图书馆东侧的平台、居民楼窗罩与树影 |
| 08 场南篮，底线 | 升旗台方向的树木、围网和通道 |
| 14 场南篮，向右转 | 鹤鸣楼外墙、背光窗框和入口。向球场西侧看田家炳楼弧形玻璃 |
| 任意场地中圈 | 相邻半场、背靠背篮架与通道 |

## 实现与边界

- `src/baita-academic.js`、`baita-north.js`、`baita-housing.js`、`baita-blocks.js` 沿用原建筑位置和开间。细化窗框断面、窗台、屋面、滴水沿、挑台、门厅和外机。装配细节、窗帘、磨损和树形为美术拟合，依据及不确定处见[参考资料](baita-references.md)。
- `src/baita-batch.js` 为不同材质分配粗糙度、金属度、表面起伏及遮蔽。窗后明暗通过视差近似。玻璃使用按时段缓存的场景反射，无法精确反映移动球员或每一处窗户的局部视野。
- `src/baita-skylight.js` 保存静态立面的天光可见度。烘焙使用楼体各自的局部坐标，按 56 个方向计算遮挡。改动建筑构件后在根目录运行 `node tools/baita-bake.cjs` 更新图集。游戏运行时直接读取已生成的资源。
- `src/baita-surface.js` 分离 3072 像素的划线图、场地坐标磨损图和细颗粒层。`src/gear.js` 与 `src/baita.js` 分别控制实战篮架和邻场实例。篮架碰撞尺寸不变。
- `src/baita-boughs.js` 和 `src/vale-materials.js` 为校园生成四种枝叶图案，保留林带与树位。`src/baita-border.js` 细化护网、绿篱、石料和翻盖桶。`src/baita-track.js` 为田径场缓存单独的投影，升旗台位于原处。
- `src/baita-light.js` 在高画质且设备支持 4 倍多重采样的情况下，使用场景深度估算局部环境光遮蔽和短距离漫反射回光。第一人称手部和界面随后绘制。低画质保留静态立面烘焙，跳过屏幕空间遮蔽、校园反射采样和远场投影。

## 复测

开发机安装项目依赖和 Edge 后可运行以下命令。

```sh
node tools/baita-graphics.cjs
node tools/campus.cjs
node tools/match.cjs baita
node tools/courts.cjs baita
node tools/settings.cjs
node tools/perf.cjs baita
node tools/bay.cjs baita
```

前两项分别验证画面与玩法。第三至第五项覆盖人机对局、三人房间、观战、切图、重连和设置。最后两项记录浏览器帧间隔并导出各机位截图。帧间隔受设备、窗口大小、浏览器及刷新率影响。
