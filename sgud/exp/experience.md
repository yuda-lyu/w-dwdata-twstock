# 累積經驗

本檔為執行工作時特有之累積經驗,留給後續之嘗試、執行與判斷,由agent自行編列、擴充與維護.過長時抽出舊者為`experience_<年月日>.md`,並於本檔註明何時抽出.

## 建立(2026-11-30,原型;與w-dwdata-usstock為同一核心,差異集中於`src/market.mjs`、入口檔與測試之fixture)

- **來源之行為先探測再寫碼**(公開端點,只送代號與期間,請求間隔1.2秒;兩個套件合計約40個請求):空範圍為HTTP 200而無`timestamp`;無此代號為404;期間全在未來與起日晚於迄日皆為400(說明文字不同);上市與上櫃之後綴用錯回404(`6488`預設`.TW`無資料、`6488.TWO`有資料);`period1`可為負;原始回應存於暫存夾,見規則帳本〈站點與判準〉.
- **台股早期資料之品質**:`2330.TW`全史早期之成交量量綱不一致(2000 ~ 2009年大於1e10)、春節前後補平盤零量列、配股記為分割(分子分母為非整數);皆原樣保留(見規則帳本).
- **`opt.market`之檢測次序**:代號格式先於`opt.market`(代號無效時拋代號之訊息);`opt.market`對指數亦檢測(無效之值不因不適用而被放過),但不影響指數之代號;變異「先檢`opt.market`」由`unit-market` M5最後一案殺死.
- **`Date.parse`對字串過寬**:`Date.parse('-5')`、`'5 5 5'`皆得到有效時刻,`Retry-After: -5`被當成年份而得到0毫秒之等待;`Retry-After`之日期須先驗IMF-fixdate格式再交給`Date.parse`(`unit`層以`'5 5 5'`、`'-5'`、`'soon'`驗證).
- **整數鍵依數值遞增列舉**:測「事件依日期排序」時,物件之鍵若為epoch秒(整數鍵),`Object.entries`本就依鍵遞增,與日期遞增同序,使「排序被拿掉」之變異存活;須讓鍵之次序與`date`欄之次序不同才驗得到排序(`unit-parseChart` P12之後段).
- **`Number.isFinite`不做型別轉換**:`Number.isFinite('12')`為false,故`isPos`之`typeof v === 'number'`與`Number.isFinite`部分重疊,拿掉前者之變異為等價變異(以隨機輸入對拍驗證);保留前者是為使意圖明確.
- **兩類觀察事件同名會互相干擾**:`syncData`把`opt.onTrace`同時用於輪次事件與轉傳給請求層之事件,初版兩者都有`done`而使測試之等待判錯;改輪次事件為`syncRun`、`syncDone`.
- **自寫工具函數先查wsemi**:資料夾名之檢測原自寫正規式與保留名表,查wsemi得`isFileName`(`platform: 'win32'`、`win32Strict: true`)已含,改用;原子寫檔用`fsWriteTextAtomic`;`getOptReader`讀`opt`(永不拋、無效時於`opt.debug`輸出固定詞彙之警告).wsemi無「判定整數後回傳轉換值」與「無效即拋」之讀取,故`src/opts.mjs`之`rdInt`、`rdStrict`為自寫(見`sgud/feedback/feedback.md`).
- **跨套件規格未能讀取**:撰寫時無從讀取主控端維護之跨套件規格(輸入檢測規格等),選項之檢測(執行參數無效改用預設、決定資料口徑者無效即拋、整數類接受數字字串並轉為數值、訊息`invalid <名稱>: must be <種類>`且不帶輸入值、檢測先於任何副作用)與觀察回調(`onTrace`)之作法,係依既有同系列套件(w-dwdata-binance)之規則帳本與JSDoc所引之條號(K3、K4、K7、V17、V19、V20、§11、R-TRACE-01)推斷;正式建立前宜以規格逐份核對.
- **測試不連網之作法**:本機假伺服器(`test/tools/fakeServer.mjs`,埠由作業系統配發,依腳本依序回應,腳本用完回410使多出之請求現形)加注入之`timers.sleep`與`timers.now`(重試之等待只記錄毫秒數、節制之時鐘由測試控制);連網之測試集中於`api-network.test.mjs`一檔(節制為行程內之狀態,不同測試檔在`mocha --parallel`下是不同行程,分開會使請求過密).
- **合成資料**:`test/tools/chartData.mjs`之`bar(i)`使各根之開、收、高、低、量、還原收盤之比皆隨序號改變,看值即知來自哪一根;時間戳由當地日期與時刻依fixture之偏移產生,時區換日之測試以當地晚間(或凌晨)之時刻使UTC日期與當地日期不同.
- **變異測試之作法**:鏡像根(複製套件含`node_modules`,不建目錄連結)逐項植入單點變異,以`mocha --no-parallel --bail`(不含連網之測試檔)判定;find須恰出現一次、依檔案實際換行轉換;每次執行前先把`src`與`test`同步到鏡像根並先跑基準.

## 改為核心之薄包裝(2026-11-30)

- **測試不借核心之測試工具**:假伺服器隨核心移走,薄包裝之`api-entrances`於該檔內自備最小之本機假伺服器(依序回應、記網址),夾具只留台股常數與合成回應;不引用核心之`test/`內部檔.
- **修前版與變異會退回官方網址**:原型於`opt`不可讀時視為未給而用預設`endpoint`;新測試之守門以`net.Socket.prototype.connect`擋下一切非本機連線(原型之axios與核心之fetch皆經此),`after`斷言0次.只替換全域`fetch`擋不到axios.
- **新匯出以命名空間匯入**(`import * as market`):修前版沒有`twMarket`時仍逐案以斷言失敗呈現,而非整檔載入失敗.
- **修前紅鏡像**:原型相依axios,新`package.json`已移除;於`./tmp`之鏡像以只含axios之`package.json`安裝(`npm install --prefix`),`wsemi`由上層`node_modules`解析.
- **「讀取失敗不拒」之變異要單獨殺**:以`view.rd.read`取原值(讀取拋錯為`undefined`)再自行檢查無效值,才保留「無效值仍拒」而只拿掉讀取失敗之拒絕;直接改用`view.rd`會同時放過兩者,分不出由哪一案抓到.
- **套件根未入版控之檔會進npm包**:本套件無`files`欄位與`.npmignore`,除npm固定排除者(如`package-lock.json`)外,套件根未被`.gitignore`列出之檔(含說明用之暫存文件)皆入包;提交與發布前以`npm pack --dry-run`核對清單.
- 上節所述之`src/opts.mjs`等實作與其測試已移至核心,上節為原型時期之紀錄.

## 連動升級核心1.0.2後之修正(2026-12-01)

- **Proxy之`get`陷阱不再算「讀取」**:核心1.0.2改經wsemi 1.9.91之`getOptReader`讀`opt`,每鍵只取一次描述子(`Object.getOwnPropertyDescriptor`),Proxy之`get`、`has`、`ownKeys`陷阱不被諮詢;核心1.0.1之快照為`hasOwnProperty`(觸發`getOwnPropertyDescriptor`陷阱)後再`o[k]`(觸發`get`陷阱).以Proxy表達「鍵之讀取拋錯」之測試改用`getOwnPropertyDescriptor`陷阱(新舊讀法皆拒);只用`get`陷阱者釘住的是讀法而非規則,讀法一改即紅.
- **判定紅燈歸屬先以探針對新舊版各跑一次**:探針以Proxy記錄被諮詢之陷阱,並對四入口各試「`get`陷阱拋錯」「`getOwnPropertyDescriptor`陷阱拋錯」「存取器拋錯」「`get`陷阱與描述子不一致」;舊版以`npm pack`取得、解到`./tmp`之鏡像根(只複製檔、不建連結),以鏡像根為工作目錄跑測試,堆疊之路徑可確認載入的是鏡像內之版本.
- **上游之下游影響表會漏列**:核心之修正報告以訊息字面Grep下游而判本套件「測試不受影響」,實際E6以`get`陷阱為夾具而紅;改讀取機制之上游輪,下游之`new Proxy(`、`defineProperty(`夾具亦須盤點(見`sgud/feedback/feedback.md`).
