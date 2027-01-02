# 規則帳本

本檔為套件設計與開發階段之規則帳本(藍圖),為要求程式碼須長成什麼樣,或由規格產出之測試有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等.當前已做到哪些記於`sgud/state/state.md`.過長時依類型拆為`rulebook_<類型>.md`,本檔只留索引.

本套件為台股(上市櫃、ETF、指數)日線下載之薄包裝,共用核心為`w-dwdata-yahoo`.**請求、重試、節制、解析、還原、落檔、同步與選項之檢測等共用規則(核心帳本之W1~W5、W7~W22)以核心之`sgud/rule/rulebook.md`為準,本檔只記本套件之規則**(W6沿用原編號;本套件新增者以TW起首,免與核心之編號混淆).

測試之執行:`npm test`;單檔:`npx mocha --no-parallel test/<檔> --timeout 180000`(須以套件根為工作目錄).連網之手動核對:`node test/tools/liveNetwork.mjs`(不在`npm test`內).

## 軸

- **代號**:個股與ETF(4~6位數字加可選之1個字母)、市場後綴(無、`.TW`、`.TWO`)、指數(`^TWII`);大小寫;非字串與非ASCII.
- **`opt.market`**:未給、`null`、`TW`、`TWO`、給了而無效(含假值`''`、`0`、`false`與`[]`、`{}`)、讀取拋錯(存取器之getter、Proxy之`getOwnPropertyDescriptor`陷阱;Proxy之`get`陷阱不被諮詢)、與代號之後綴相符或不符;`opt`本身不可讀(核心W15).
- **入口**:`getCode`、`downloadData`、`saveData`、`syncData`(四者皆經同一`normalizeSymbol`).

## 規則

### W6 代號與`opt.market`(單一擁有者:`src/market.mjs`)

- 代號先驗格式再轉來源所用之代號,格式不合於連網前拋`invalid symbol: must be a Taiwan stock code like '2330', '2330.TW', '6488.TWO' or '00878', or an index like '^TWII'`(固定訊息,不帶輸入值).
- 個股與ETF:代號(去後綴後)為`/^[0-9]{4,6}[A-Za-z]?$/`(如`2330`、`00878`、`006208`、`00631L`、`2882B`),後綴`/^(.+)\.(TW|TWO)$/i`(`.TW`上市、`.TWO`上櫃);未帶後綴時補`opt.market`(`'TW'`或`'TWO'`,預設`'TW'`);轉為`<代號大寫>.<後綴大寫>`.指數:`/^\^[A-Za-z0-9]{1,8}$/`,轉大寫,不加後綴,不受`opt.market`影響.只收ASCII(先驗格式再轉大寫).
- `opt.market`屬決定資料口徑之選項,經核心之`view.strict`讀同一份快照:`undefined`與`null`視為未給;給了而不是`'TW'`或`'TWO'`、或讀取拋錯即拒`invalid opt.market: must be one of 'TW', 'TWO'`(任何代號皆檢測,含指數);代號已帶後綴而與`opt.market`不同者拒`invalid opt.market: must be the same as the suffix of symbol`;代號格式之錯誤先於`opt.market`之錯誤(核心於呼叫`normalizeSymbol`前已把`market`讀入快照,讀取拋錯者於`view.strict`時才拒).
- `opt.market`之讀取(快照由核心經wsemi之`getOptReader`取得):每鍵只經一次`Object.getOwnPropertyDescriptor`讀自有屬性(存取器以`opt`為`this`呼叫其getter一次;Proxy只觸發`getOwnPropertyDescriptor`陷阱,`get`、`has`、`ownKeys`陷阱不被諮詢),**讀取拋錯指取描述子或getter拋錯**;使用之值即描述子之值(檢測之值即使用之值).測試:`unit-market` M4(存取器、`getOwnPropertyDescriptor`陷阱即拒;`get`陷阱拋錯而描述子為`'TWO'`者照用`'TWO'`)、`api-entrances` E6(存取器、`getOwnPropertyDescriptor`陷阱,四入口皆拒).
- 四入口一致:皆於連網、建夾、寫檔之前經同一`normalizeSymbol`(`getCode`、`syncData`同步拋錯,`downloadData`、`saveData`reject);回傳另受核心之另驗(通用之Yahoo代號規則且已大寫,核心W21).
- 後綴用錯(上市之代號配`.TWO`、上櫃之代號配`.TW`)時來源回404,`downloadData`回`[]`,不自動改試另一個市場(實測:`6488`預設為上市,無資料;`6488.TWO`有資料).
- 不收:美股代號、位數不對者、含空白與路徑或查詢字元者.
- 盤點:`Grep "normalizeSymbol|optKeys|view\." src`:只在`market.mjs`;呼叫端在核心(`createDwdata`之`readCode`、`readDownload`、`readSave`).
- 測試:`unit-market` M1~M6;`api-entrances` E1~E6.

### TW1 對外介面與接線(薄包裝)

- 預設匯出`WDwdataTwstock()` = `createDwdata(twMarket)`,以深層路徑`w-dwdata-yahoo/src/createDwdata.mjs`引用,回傳`{ downloadData, saveData, syncData, getCode }`(`src/WDwdataTwstock.mjs`).
- 市場描述`twMarket`(`src/market.mjs`之具名與預設匯出)為`{ pkg: 'w-dwdata-twstock', optKeys: ['market'], normalizeSymbol }`;市場專屬之選項一律列於`optKeys`並經`view`讀取,不直接讀呼叫端之`opt`(核心W21).
- 本套件不實作、不複製核心之請求、解析、落檔等碼;須改共用行為者改核心(經通報),不在本套件繞過.
- 測試:`api-entrances` E1~E4(真實之核心與本機假伺服器,接縫不用替身;網址之代號段、檔名、`code`、`getCode`).本機假伺服器寫於該檔內;該檔另擋下一切非本機之連線(修前版或變異退回預設網址時不連來源),`after`斷言0次.

### TW2 相依、建置與發布

- `dependencies`為`w-dwdata-yahoo ^1.0.2`、`wsemi ^1.9.91`;不依賴axios;不用`peerDependencies`.
- dist(`main`)由rollup沿深層引用打包核心與wsemi之模組(`toolg/gDistRollup.mjs`之`external`只列Node內建之`path`、`fs`、`zlib`、`crypto`(後兩者為核心內嵌之`w-dwdata-source`所用));**核心之任何修正須待本套件重建發布才到達以`main`引用者:核心發布即連動重建本套件**.
- `toolg/`與`script.txt`依主控之發布與建置腳本規格(與核心同型),不另立寫法.
- 檢查:於副本以`toolg/gDistRollup.mjs`建dist,`require`與`import`皆可載入、`getCode('2330')`為`2330.TW`,dist內之`require`只有`path`與`fs`.

### TW3 連網核對

- `test/tools/liveNetwork.mjs`(手動;N1~N3,約6個請求;`kind`、`httpStatus`、`attempts`取自`opt.onTrace`之`result`與`done`事件;全部通過離開碼0).以固定之歷史區間斷言,來源修訂歷史資料時須更新斷言.

## 站點與判準(台股)

實測於2026-11-30,公開端點,不帶金鑰:

- `2330.TW` 2020-01:15列,首2020-01-02、末2020-01-31(元旦與2020-01-21 ~ 2020-01-29之農曆春節休市);2020-03:22列,除息一筆(2020-03-19,2.5元);全史(`dayStart`預設)6,688列,自2000-01-04至2026-11-27,除息45筆、分割10筆;`^TWII` 2020-01-01 ~ 2020-01-14共9列,全史7,206列自1997-07-02;`6488.TWO` 2020-01-01 ~ 2020-01-14共9列,而`6488.TW`(上市後綴)無資料;不存在之代號(如`0000.TW`)回404:`{"chart":{"result":null,"error":{"code":"Not Found","description":"No data found, symbol may be delisted"}}}`.
- `meta.gmtoffset`為28800、`exchangeTimezoneName`為`Asia/Taipei`、`currency`為`TWD`;開盤時刻為當地09:00(UTC 01:00),日期由核心依時區名逐筆換算(核心W1).
- **早期之成交量異常**:`2330.TW`自2000-01-04至2009-01-19之1,447列`Volumn`大於1e10(最大約4.5e11),2010年後最大為169,755,000.
- **補平盤零量列**:`2330.TW`全史109列`Volumn`為0且開高低收相等(2000 ~ 2005年共94列,日期集中於各年農曆春節前後);`0050.TW` 2025-06-02 ~ 2025-06-25共18列,其中2025-06-11、06-12、06-13、06-16、06-17為平盤零量列(開高低收皆47.1625),同期之分割事件為2025-06-11之4比1,分割前後之`Close`皆約44 ~ 48(已依分割調整).
- **股票股利記為分割**:`2330.TW`之`events.splits`於2000 ~ 2009年有10筆,如`128:100`(2000-05-15)、`114.0867:100`(2004-06-14)、`1.005:1`(2009-07-15),分子與分母可為非整數.
- 判準:資料以來源之回應為準,本套件不補值、不內插、不剔除平盤零量列.

## 破壞性變更紀錄

- 1.0.0(首版,改為核心之薄包裝):相對原型(單一套件之實作)之刻意差異——`opt`不可讀即拒(原型:視為未給);`opt`為陣列、函數、類別實例或其他非一般物件即拒(原型:數字、字串等非物件亦非函數之值視為未給,陣列、函數、類別實例之鍵照讀);只讀`opt`之自有屬性(原型:繼承之鍵亦讀);`opt.market`讀取拋錯即拒(原型:視為未給);`opt.market`之訊息改為`must be one of 'TW', 'TWO'`與`must be the same as the suffix of symbol`;`syncData`於建立時取`opt`之快照,其後各輪以同一快照執行,建立後改`opt`不影響(原型:每輪重讀呼叫端之`opt`).其餘共用行為之差異見核心帳本〈破壞性變更紀錄〉.
- 1.0.2(連動升級核心1.0.2、wsemi 1.9.91;相對1.0.1):①`opt.market`只經自有屬性之描述子讀一次,Proxy之`get`陷阱不被諮詢——`get`陷阱拋錯而描述子之值合格者改為照用描述子之值(1.0.1:經`get`陷阱讀取,拋錯即拒`invalid opt.market: must be one of 'TW', 'TWO'`);存取器之getter或`getOwnPropertyDescriptor`陷阱拋錯者照舊拒.②代號無效且`opt`本身非一般物件或不可讀時,`getCode`先報代號之訊息(`syncData`、`downloadData`、`saveData`仍先報`invalid opt: must be a readable object`;1.0.1:四入口皆先報`opt`),係核心依V4丙於`getCode`不另拒`opt`本身而由`normalizeSymbol`之`view.strict`拒之所致,本套件無測試釘住此組合.其餘見核心帳本〈破壞性變更紀錄〉.
