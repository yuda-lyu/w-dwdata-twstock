# 狀態

本檔為當前已開發功能之最新狀態(現況),接續工作時先讀此檔.只記現況,過程寫入`sgud/exp/experience.md`;規則(藍圖)見`sgud/rule/rulebook.md`;共用行為之現況見核心`w-dwdata-yahoo`之`sgud/state/state.md`.

本套件版本1.0.0(未發布),為共用核心`w-dwdata-yahoo`(`^1.0.1`)之薄包裝;`dist/`、`docs/`由發布列(`script.txt`)產製,本庫根未產.

## 功能與狀態

| 功能 | 狀態 | 規則帳本 | 測試檔 |
|---|---|---|---|
| 台股代號與`opt.market`(`getCode`;上市、上櫃後綴、ETF、指數) | 已完成 | W6 | `unit-market`、`api-entrances`(E1、E5、E6) |
| 對外介面`{ downloadData, saveData, syncData, getCode }`(`createDwdata(twMarket)`) | 已完成 | TW1 | `api-entrances`(E1 ~ E4) |
| 下載、清理、還原、事件、重試、節制、`saveData`、`syncData`、選項之檢測 | 由核心提供 | 核心帳本W1 ~ W5、W7 ~ W22 | 核心之測試 |
| 相依、dist打包、`toolg/`、CI等標準檔 | 已完成 | TW2 | 建置副本驗證(見下) |
| 連網核對(手動) | 工具已寫;**改為薄包裝後尚未實跑** | TW3 | `test/tools/liveNetwork.mjs` |

## 最近一次驗證

- 日期:2026-11-30(改為薄包裝之輪).核心1.0.1、wsemi 1.9.90、Node 24.22.1.
- 測試:`npm test`全套12案(unit 6、api 6)綠;連跑5次、`api-entrances`單檔20次皆綠;於`npm pack`解開之目錄(相依自裝)12案綠.
- 修前紅(新測試對原型之`src`):`unit-market` M1、M4、M5紅,M2、M3、M6綠(行為保持);`api-entrances` E5、E6紅,E1 ~ E4綠(行為保持).
- 變異:`src/`植入31項全數被殺死——市場描述26項(含補後綴拿掉、`opt.market`不檢查、後綴與market不一致不拒、讀取失敗不拒),入口層級5項(任一入口不檢`market`、拒絕時才送請求、拒絕前建資料夾;驗`api-entrances`之「四入口皆拒、不連網、不建夾」有鑑別力).
- dist:於副本以`toolg/gDistRollup.mjs`建置並`npm pack`安裝,`require`與`import`皆載入、`getCode('2330')`為`2330.TW`;經dist對本機假伺服器之`downloadData`、`saveData`正常;dist只`require`了`path`與`fs`.
- Lint(`src`、`test`、`g-saveData.mjs`)0錯0警告;JSDoc產製通過;自有套件濫用掃描必修0、待判讀0.

## 已知缺口與待辦

- `test/tools/liveNetwork.mjs`改寫後未對真實來源實跑(本輪不連網);原型之對應測試於2026-11-30建立輪通過.
- 429與403之真實回應未實測(核心以假伺服器測試).
- 個股與ETF只收4~6位數字加可選之1個字母之代號、後綴只收`.TW`與`.TWO`(指數另依W6);興櫃等其他板別、權證與債券是否可由來源取得未驗證.
- 台股早期資料之品質屬來源之限制,本套件原樣保留(見規則帳本〈站點與判準〉).
- `toolg/gDistRollup.mjs`之未用`getFiles`匯入為發布腳本之標準寫法,lint僅此1項.
- 套件根之建議檔(`建議新增...md`)未入版控且未被忽略,提交與發布前須移出或排除(否則進版控與npm包).
