# 住宅改造模型

[開啟 V55 互動模型](https://thlintw.github.io/neisi-house-model-view/?v=55) · [原始平面圖](references/plans/floors.jpeg) · [街景影片預覽](references/street/preview.mp4)

## 參考資料

| 目錄 | 內容 |
| --- | --- |
| [街景與現況](references/street) | 現況照片、Google 街景、前院、巷道與手機錄影 |
| [基地](references/site) | 空照、地籍圖及面寬、前院、左側深度、鄰屋量距 |
| [平面](references/plans) | floors.jpeg 是標註原圖，layout-study.png 是格局推演 |
| [設計參考](references/design) | 車庫及立面標記、玻璃磚門、玄關草圖、店面門窗與進深比較 |

量距與屋況均為設計參考。面寬約 10.86 m，巷寬約 3.5 m，左右棟距估計 0.8–1 m。空照前院量距 3.95 m 以二樓外緣為準，一樓另有內凹。左側量距 13.43 m，地籍截圖登記面積 282.21 m²。V49 起，互動模型改用現場實量的尺寸（見下方「實際尺寸」），施工前仍須複核。圖片與影片含位置、門牌及地籍資訊，原始標示及權利歸原提供者。

## 模型版本

| 版本 | 用途 |
| --- | --- |
| [原始](models/Neisi_Original.blend) · [GLB](models/Neisi_Original.glb) | 初期格局對照 |
| [Layout](models/Neisi_Layout.blend) | 室內配置研究 |
| [Canopy](models/Neisi_Canopy.blend) | 遮雨棚方案 |
| [Alley V6](models/Neisi_Alley_v6.blend) | 巷道及鄰棟 |
| [RightParking](models/Neisi_RightParking.blend) | 右側停車替代方案 |
| [V8](models/Neisi_V8.blend) | 左側停車與封樓板 |
| [V12](models/Neisi_V12.blend) | 取消玄關後的配置 |
| [V15](models/Neisi_V15.blend) · [V16](models/Neisi_V16.blend) | 後期外觀與網頁模型基底 |
| [V55](src) | 現行互動版。依現場實際尺寸調整比例、Three.js 渲染、階梯形屋頂、女兒牆接合、玻璃磚、依外觀照片的右側白框前窗、依平面圖開在前後錯開處側牆的淺木正門、前院右側的矮圍牆與龍舌蘭盆栽花台、車庫兩台車與後牆收納、一二樓室內隔間、二樓白框窗、正面漆白磨石子外牆、全面寬半庭院深的遮陽板、右側 L 型廚房與餐廳、兩者之間的吧台窗、碗盤中高櫃、後門邊檯面上的水波爐、餐廳大掛鐘、廚房磁磚牆、客廳 L 型沙發與木格柵牆、餐廳電器櫃與冰箱、依實景照推估的兩側與後方窗戶（含封起的冷氣孔）、餐廳與走道長牆的三聯山海畫、編織圓盤與植物小畫、一樓左側孝親房（經更衣間通往餐廳與廚房）、後方洗衣晾衣間（洗衣機與烘衣機疊放、後窗前橫向的升降曬衣架、窗下折衣台與矮凳、左側通往後院的後門）與轉角 L 型儲藏貨架、更衣間與無障礙乾濕分離浴廁、二樓前側兩套日式洗面所與浴廁（右側屬主臥，左側共用）、二樓左側音樂閱讀區（架高榻榻米、書牆、電鋼琴與大提琴）、二樓前方右側的日式簡約主臥（L 型榻榻米臥榻與衣櫃）、二樓樓梯口通往左側的圓拱門、各空間 1.6 m 眼高的步行導覽、室內柔光與窗外日光、透視與正交視角切換、日夜切換（夜間點亮各盞燈，庭院與陽台有戶外燈）、可開關的車庫鐵捲門、可分別選擇左右兩台車（Tiguan、Swift、Solterra、M5 Touring、bZ4X Touring）與停車方式（車庫雙車、車庫車道各一、車道雙車）、二樓前方左側的書房（冷氣孔下的大鐵架與旁邊掛旗子的工作台、靠浴室牆的電腦桌、垂直牆面當隔間的長鐵架、門邊靠牆的抽屜櫃與右側小書桌）、有電視、沙發與雙人書桌的多功能區與後方兩間女兒房（左草綠、右粉藍）、樓梯下儲藏室、通往頂樓的樓梯、照現況造型的單斜頂屋突與內縮 30 cm 的灰白女兒牆在網頁執行時套用，未回寫 V16 Blender 檔 |

下載 .blend 請開啟檔案頁並選 Download raw file。

## 網頁開發

互動版以 SolidJS、TypeScript、Vite、Tailwind CSS 與 Three.js 製作，套件管理使用 pnpm。需要 Node.js 22 以上。

```sh
pnpm install
pnpm dev       # 開發伺服器
pnpm build     # 型別檢查並輸出到 dist/
pnpm preview   # 預覽 build 結果
```

| 位置 | 內容 |
| --- | --- |
| [src/components](src/components) | 標題、工具列、視角列、圖層面板（Tailwind 主題在 src/styles.css） |
| [src/dimensions](src/dimensions) | /dimensions 頁面：照原始平面圖重畫的一、二樓，直接在圖上填各空間的實際長寬，資料只存在瀏覽器內 |
| [src/viewer](src/viewer) | 相機、操作、模型處理、Three.js 與 Canvas 備援渲染 |
| [src/assets/model](src/assets/model) | V16 網頁模型資料。xyz.bin 為 Int16 座標（除以 400 為公尺），mesh.bin 為 Uint32 三角形與顏色 |

### 實際尺寸

單位為 cm，寬 × 深。

| 樓層 | 左側 | 右側 |
| --- | --- | --- |
| 一樓 | 車庫 490 寬、後方臥室與衛浴深 349、最後方洗衣間 260 × 473 | 客廳 483 × 556、餐廳深 349、廚房 484 × 333 |
| 二樓 | 前房 490 × 391、起居空間 490 × 349、後房 256 × 475 | 前房 483 × 391、起居空間 483 × 349、後房 483 × 330 |
| 庭院 | 488 × 697 | 532 × 554，總寬 1020 |

右側外牆全長 1510，左側後方比右側多出 140。牆面與家具在各檔案裡仍用最初推估的座標，載入時由 src/viewer/survey.ts 對到實際位置：牆面依對照表伸縮，家具盡量維持原尺寸，差距由走道與層架吸收。木地板、車輛、車庫前的木天花，以及頂樓樓梯與屋突（src/viewer/rooftop.ts）直接使用實際座標。再量到新尺寸時，修改該檔的對照表。

src/assets/model/cars/ 裡每台車各有一個 .bin 與 .json，是由下載的 GLB 或 OBJ 打開駕駛座車門、移除看不到的內裝並減面而成的外殼，網頁選到那台車才會下載。停放位置依車長與車寬在 src/viewer/cars.ts 計算：停在車庫時，副駕側後照鏡離牆約 5 cm，車門開到不碰到另一台車為止；其他停法由網頁把車門轉回關上。Tiguan 與 Swift 可用下列指令重新產生，Solterra、M5 與 bZ4X 由這支程式較早的版本產生。原檔不在 repo 內。

```sh
node scripts/convert-cars.mjs 2021_volkswagen_tiguan.glb 2022_suzuki_swift.obj
```

只換其中一台時，另一台的檔名改寫成 `-`，就會保留現有的檔案。

kitchen.bin 與 kitchen.json 是一樓右側廚房的模組櫃，取自 projectktpe-web-svelte 的目錄模型 source_20261104.glb，尺寸未更動。排列方式在 src/viewer/kitchen.ts，與餐廳之間的吧台窗在 src/viewer/barWindow.ts，正面的前窗與正門在 src/viewer/entry.ts；抽油煙機與冰箱為示意，窗戶位置依實景照的磁磚格數推估。重新產生的指令如下。

```sh
node scripts/convert-kitchen.mjs <projectktpe-web-svelte>/static/models/source_20261104.glb
```

| 車輛模型 | 長 × 寬（不含後照鏡）× 高 | 作者 | 授權 |
| --- | --- | --- | --- |
| [2021 Volkswagen Tiguan](https://sketchfab.com/3d-models/2021-volkswagen-tiguan-1a027a22e1ca474ca156376dc92b098b) | 4511 × 1859 × 1675 mm（R-Line） | [BloxBloger](https://sketchfab.com/BloxBloger) | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)，限非商業使用 |
| [2022 Suzuki Swift](https://sketchfab.com/3d-models/none-ee9bcbc912e6455cbe10a63ff89edd0a) | 3840 × 1735 × 1495 mm | [tonielpro520](https://sketchfab.com/tonielpro520) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Subaru Solterra](https://sketchfab.com/3d-models/subaru-solterra-c4ed11fadbc0448082a95dabea5894bf) | 4690 × 1860 × 1650 mm | [Nieve5677](https://sketchfab.com/niev) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [2025 BMW M5 Touring (G99)](https://sketchfab.com/3d-models/2025-bmw-m5-g99-touring-8ec29db93e764b3dbd39aef896547d91) | 5096 × 1970 × 1516 mm | [007](https://sketchfab.com/tangwang920) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Toyota bZ4X Touring (2026)](https://sketchfab.com/3d-models/none-6cb01379a1674e0ab08a4cc45fb75b04) | 4830 × 1860 × 1675 mm | [BMW'S Lost Proxy](https://sketchfab.com/Bmws_Lost_Proxy) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

推送到 main 後，GitHub Actions 會執行 build 並將 dist/ 部署到 GitHub Pages。網頁需經由伺服器開啟，直接雙擊 HTML 檔無法載入。

## 街景錄影原檔

preview.mp4 是無聲縮小版。下載 repo 後在根目錄執行下列指令，即可依序合併六段，還原原始影音。

```sh
cat references/street/walkthrough.mp4.part0[0-5] > walkthrough.mp4
```

Windows、macOS 與 Linux 也可使用 Python 3。

```python
from pathlib import Path
from hashlib import sha256

video = b''.join(Path(f'references/street/walkthrough.mp4.part{i:02d}').read_bytes() for i in range(6))
assert sha256(video).hexdigest() == 'dceb3d031ac410763e8710213cccbf5e778297ca4a909775d909f925b3053700'
Path('walkthrough.mp4').write_bytes(video)
```
