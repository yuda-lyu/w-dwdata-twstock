# 回饋

本檔記任務中發現之自有套件、全域技能、全域設定之調整與抽提提案,只增不改(處置結果另記一列,寫明承接哪一列);回饋是紀錄與提案,實際修改走各自之通報管道.

| 日期 | 類別 | 對象 | 內容 | 依據 |
|---|---|---|---|---|
| 2026-11-30 | 自有套件 | wsemi `getOptReader` | 只提供「無效改用預設」之讀取;「決定資料口徑之選項」須「給了而無效即拋」(`undefined`與`null`視為未給、訊息不帶輸入值),各套件須自寫(本庫`src/opts.mjs`之`rdStrict`).建議於`getOptReader`新增嚴格模式或同族函數 | `src/opts.mjs`;`getOptReader`之JSDoc(無拋錯模式) |
| 2026-11-30 | 自有套件 | wsemi `iseint` | 判定通過後取轉換值(`Number(v.trim())`,`-0`以0計)無對應之公開函數,各套件自寫(本庫`src/opts.mjs`之`rdInt`);建議新增同範圍設定、判定通過即回轉換值之函數(`eintVal`於`iseint.mjs`內未匯出) | `src/opts.mjs`;`wsemi/src/iseint.mjs`之`eintVal` |
| 2026-11-30 | 全域技能 | role-coder-for-validate(開發新自有套件之跨套件規格對照) | 該對照須讀主控端之跨套件規格(索引與各份),子代理離線時無從讀取,只能依既有同系列套件之規則帳本所引之條號(如K3、K4、K7、V17、V19、V20)推斷其內容;建議派工時由主控把相關規格(或其摘要)附進任務書,或於技能載明「無法讀取時列為未做並於回報標明」 | 本次原型之驗證步驟 |
| 2026-11-30 | 全域技能 | 逐項變異測試(承接既有建議) | 本次再自寫約150行之鏡像根變異harness(同步src與test、find須恰一次且依實際換行、判定殺死或存活或未判定、還原後雜湊核對);與既有回饋相同,建議抽提為全域技能或標準工具 | 本次`mut/mutate.mjs`(暫存) |
| 2026-11-30 | 自有套件 | w-dwdata-yahoo 之帳本與README | 〈破壞性變更紀錄〉之「`opt`不可讀或非一般物件即拒(原型:視為未給)」不精確:原型經wsemi之`getOptReader`,陣列、函數、類別實例之鍵照讀(繼承鍵亦讀),只有非物件亦非函數與讀取拋錯者視為未給;並漏列「`syncData`於建立時取`opt`快照(原型每輪重讀)」.README之「同一行程內…共用同一節制」宜寫明為同一`globalThis`(`worker_threads`之各執行緒各自節制).本套件帳本與README已各自寫對 | 改為薄包裝時之獨立審;核心`src/opts.mjs`之`checkOpt`、`snapOpt`,`src/createDwdata.mjs`之`readSave`,`src/requestChart.mjs`之`getGate`;wsemi`src/getOptReader.mjs`之`readKey` |
| 2026-11-30 | 全域技能 | role-coder-for-test §5.2(會起外部程式或送外部請求之測試) | 該節以全域`fetch`替身守門,擋不到經`node:http`之用戶端(如axios);新舊版對跑(修前紅、變異)時舊版可能仍用http模組而退回官方網址.建議列出在`net.Socket.prototype.connect`層擋非本機連線之寫法(`fetch`之http與https、`node:http`皆經此,檢查在DNS查詢之前) | 本套件`test/api-entrances.test.mjs`之守門;以文件位址與主機名實測fetch(http、https)與http.get皆被擋、本機放行 |
| 2026-12-01 | 全域技能 | role-coder-for-validate Step 2 第6點、role-coder-for-test §6.3 | 改動前Grep釘住被改之物之斷言(①~④)未含「改讀取機制」(哪些Proxy陷阱被諮詢、是否呼叫getter、讀幾次):此類改動不改訊息、函數名與鍵名,只Grep字面者漏掉以Proxy之`get`陷阱或存取器為夾具之本庫與下游測試.建議Step 2第6點加⑤「改讀取機制時Grep本庫與下游測試之`new Proxy(`、`Proxy.revocable(`、`defineProperty(`夾具,逐一判定新讀法下斷言是否仍成立」;§6.3加「以Proxy表達鍵之讀取拋錯時,用單一擁有者實際諮詢之陷阱(wsemi`getOptReader`為`getOwnPropertyDescriptor`),不用`get`陷阱」 | 核心1.0.2之修正報告判本套件「測試不受影響」,連動跟跑`api-entrances` E6紅(`Missing expected exception: getCode e6-proxy`);本輪探針(暫存,已清)顯示`get`陷阱於核心1.0.2不被諮詢 |
| 2026-12-01 | 自有套件 | w-dwdata-yahoo(修正輪之下游盤點) | 改`opt`之讀取機制(改經wsemi`getOptReader`)之輪,下游影響之盤點只比對訊息字面,漏列本套件E6之`get`陷阱夾具;建議核心之處理要點加「改讀取機制時,下游以Proxy、存取器為夾具之測試一併盤點並實跑」 | 同上 |
