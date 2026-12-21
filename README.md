# 日語基礎離線溫習室（五十音・文法・N5 打底）

零外部依賴嘅日語基礎溫習網站（PWA），一開網頁就會喺背景自動下載緩存成個網站同溫習指南 PDF，無論 iOS、Android 定電腦，斷網／飛航模式都可以隨時打開溫習。

- **線上網址（GitHub Pages）：** https://learnforfun711.github.io/jp-study/

## 功能簡介

### 六大學習模組
1. **五十音（平・片）**：完整 46 個平假名與 46 個片假名、字源／記憶聯想、易混淆字辨別，以及 20 個常見外來語。
2. **濁音・長音・發音**：涵蓋濁音、半濁音、長音、促音（小っ）、拗音（ゃゅょ）、高低音調與音讀／訓讀基礎。
3. **N5→N4 文法句型**：整理 14 大核心句型、10 大必學助詞、動詞三大分類活用，以及い／な形容詞與指示詞。
4. **日本旅行日常會話**：日常禮貌、交通問路、餐廳點餐、購物免稅與酒店求助，支援關鍵字搜尋及「漢字＋平假名／純平假名」切換。
5. **N5 常用單字卡**：精選 30 個高頻單字，點擊翻面查看繁體中文與例句，並可逐張標記掌握狀態。
6. **互動測驗**：提供平假名讀音、平假→片假、易混淆片假名、發音規則及 N5 助詞與句型測驗，每題附即時解析。

### 離線與學習輔助
- **自動離線下載（PWA Service Worker）**：首次開啟網頁即會透過 `sw.js` 自動緩存主頁面、闖關遊戲、手寫筆順資料、圖示與 1.9 MB 溫習指南 PDF；頂部狀態徽章會顯示「已自動離線下載 ✓」或「離線模式運作中 ✓」。
- **溫習指南 PDF 離線檢視**：頂部可隨時開啟或下載 `japanese_foundation_study_guide.pdf`，`sw.js` 亦支援 HTTP `Range` (`206 Partial Content`)，確保 **iOS Safari** 離線開啟 PDF 正常運作。
- **語音朗讀與進度紀錄**：內建瀏覽器 `ja-JP` 語音朗讀（支援正常／慢速切換）、羅馬拼音開關，以及透過 `localStorage` 保存學習進度（可隨時重置）。

### 闖關練習室（`game.html` — 試驗分支 `exp/duolingo-game`）
- 延續和風紙感筆記本風格（全訂製 SVG 印章與文具圖示，無 emoji），包含 5 大單元共 33 關，**所有單元皆可直接跳入遊玩**（毋須強制從頭解鎖）：
  - **Unit 1 平假名基礎** / **Unit 2 片假名基礎** / **Unit 3 易混淆字特訓** / **Unit 4 濁音・半濁音・拗音** / **Unit 5 外來語與 N5 核心單字**
- **寫・選・配對三大玩法**：
  - **逐筆筆順手寫**：本地內建開源 **HanziWriter** 與 **AnimCJK (`@k1low/hanzi-writer-data-jp`)** 142 個假名筆順資料（46 平假＋46 片假＋50 濁音／半濁音），支援「描紅／默寫」切換、筆順示範與 iOS 觸控防滑。
  - **四選一／聽音辨字**：優先放入形似干擾項（例如 `シ／ツ／ン／ソ`），錯題會自動排入關尾複習。
  - **配對＋60 秒限時挑戰**：關卡內配對與獨立 60 秒連擊配對模式。
- 生命值支援切換「輕鬆無限心」／「挑戰 5 心」，並附「弱項急救」與「假名熟練度一覽」。授權明細見 [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md)。

## 離線使用與安裝方式

- **自動緩存**：首次連網開啟網頁，等到頂部徽章顯示「**已自動離線下載 ✓**」後即可離線使用；你亦可按「**離線／安裝**」檢視網頁同 PDF 緩存狀態或手動更新緩存。
- **iOS（iPhone／iPad）**：喺 Safari 開啟網頁後，按底部「**分享**」→「**加入主畫面**」。咁樣除咗可以全螢幕似 App 咁開，仲可以防止 iOS Safari 超過 7 日唔開網頁時自動清理離線緩存。
- **Android／電腦（Chrome、Edge 等）**：按頁面提示或「**離線／安裝**」入面嘅「**安裝到裝置**」，即可一鍵安裝到桌面／主畫面。

## 檔案結構

| 檔案／資料夾 | 說明 |
| --- | --- |
| `index.html` | 溫習室主程式（HTML・CSS・JS 單檔整合，含 PWA 離線狀態介面與 PDF 入口） |
| `sw.js` | Service Worker（自動預先緩存、背景更新、iOS PDF HTTP `Range` 支援） |
| `manifest.webmanifest` | Web App Manifest（相對路徑，支援 GitHub Pages `/jp-study/` 子路徑） |
| `japanese_foundation_study_guide.pdf` | 日語基礎溫習指南 PDF（約 1.9 MB，一併自動離線緩存） |
| `icons/` | PWA 與 iOS 主畫面圖示（`apple-touch-icon.png`、`icon-192.png`、`icon-512.png`） |
| `.nojekyll` | 停用 GitHub Pages 預設 Jekyll 處理，確保檔案直接原樣發布 |

## 本地預覽

Service Worker 需要透過 HTTP（`localhost`）或 HTTPS 運作，唔建議直接雙擊 `index.html` 測試離線緩存。喺專案資料夾執行：

```bash
python -m http.server 8080
```

然後用瀏覽器打開 `http://localhost:8080/` 即可。

## 更新離線緩存版本

日後如果更新咗 `japanese_foundation_study_guide.pdf` 或希望強制所有裝置重新預抓所有靜態檔案，只要將 `sw.js` 入面嘅 `CACHE_VERSION`（例如由 `"jp-study-v1"` 改為 `"jp-study-v2"`）再 push 上 GitHub 即可。
