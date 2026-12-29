# w-dwdata-twstock
A download tool for Taiwan stock daily data (listed stocks, ETFs and the TAIEX index).

![language](https://img.shields.io/badge/language-JavaScript-orange.svg) 
[![npm version](http://img.shields.io/npm/v/w-dwdata-twstock.svg?style=flat)](https://npmjs.org/package/w-dwdata-twstock) 
[![license](https://img.shields.io/npm/l/w-dwdata-twstock.svg?style=flat)](https://npmjs.org/package/w-dwdata-twstock) 
[![npm download](https://img.shields.io/npm/dt/w-dwdata-twstock.svg)](https://npmjs.org/package/w-dwdata-twstock) 
[![npm download](https://img.shields.io/npm/dm/w-dwdata-twstock.svg)](https://npmjs.org/package/w-dwdata-twstock) 
[![jsdelivr download](https://img.shields.io/jsdelivr/npm/hm/w-dwdata-twstock.svg)](https://www.jsdelivr.com/package/npm/w-dwdata-twstock)

## 定位
台股(上市櫃、ETF、指數)日線下載、還原、落檔與同步工具

## 何時用 / 不適用
- 適用:下載台股上市、上櫃之個股與 ETF 及指數(如 `^TWII`)之日線,並取得依除權息與分割還原之價格.
- 適用:以台股慣用代號(如 `2330`、`6488` 配 `market: 'TWO'`)取數,後綴由本套件補上.
- 適用:把日線整檔覆寫存成 JSON 檔,或定時同步長期更新.
- 不適用:美股請用 `w-dwdata-usstock`;其他市場或任意 Yahoo 代號請用 `w-dwdata-yahoo`.
- 不適用:三大法人、融資融券與期貨行情不在本套件;上市與期貨之日報請用 `w-dwdata-twexch`,上櫃之單日資料請用 `w-dwdata-hub`.
- 不適用:只提供日線,分鐘等其他週期不支援.

## API 一覽
<!-- wpt:api:start files=WDwdataTwstock.mjs -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| WDwdataTwstock |  | 建立台股(上市、上櫃、ETF、指數)日線之下載、存檔、同步與取代號之函數。 |

<!-- wpt:api:end -->

## Installation

### Using npm(ES6 module):
```alias
npm i w-dwdata-twstock
```

#### Example:
> **Link:** [[dev source code](https://github.com/yuda-lyu/w-dwdata-twstock/blob/master/g-saveData.mjs)]
```alias
import WDwdataTwstock from 'w-dwdata-twstock'

async function test() {

    let wdd = WDwdataTwstock()

    //來源所用之代號(不連網)
    console.log(wdd.getCode('2330'), wdd.getCode('6488', { market: 'TWO' }), wdd.getCode('^twii'))
    // => 2330.TW 6488.TWO ^TWII

    //下載2330(台積電) 2020年1月之日線(含兩端)
    let rows = await wdd.downloadData('2330', '2020-01-01', '2020-01-31')
    console.log(rows.length, rows[0].time)
    // => 15 2020-01-02T00:00:00

    //連同除權息與分割事件
    let r = await wdd.downloadData('2330.TW', '2020-03-01', '2020-03-31', { useEvents: true })
    console.log(r.rows.length, r.dividends)
    // => 22 [ { date: '2020-03-19', amount: 2.5 } ]

    //上櫃之個股: 以後綴或opt.market指定
    let a = await wdd.downloadData('6488.TWO', '2020-01-01', '2020-01-14')
    let b = await wdd.downloadData('6488', '2020-01-01', '2020-01-14', { market: 'TWO' })
    console.log(a.length, b.length)
    // => 9 9

    //存檔(每次整檔覆寫): ./data/tw50/2330.TW.json
    let s = await wdd.saveData('tw50', '2330', { fdData: './data', useShowLog: true })
    console.log(s.status, s.n, s.first, s.last, s.fp)
    // => saved <列數> 2000-01-04 <末日> <絕對路徑>

    //定時同步(預設每6小時整檔覆寫一次)
    let p = wdd.syncData('tw50', '2330', { fdData: './data' })
    p.run()
    // ...
    p.stop()

}
test()
```

## 用法

下例以本機假伺服器代替資料來源,離線可執行;實際使用時不給 `endpoint`,即向來源請求(需連網).

```alias
import http from 'http'
import WDwdataTwstock from 'w-dwdata-twstock/src/WDwdataTwstock.mjs'

let { getCode, downloadData } = WDwdataTwstock()

//來源所用之代號(不連網)
console.log(getCode('2330'), getCode('6488', { market: 'TWO' }), getCode('^twii'))
// => 2330.TW 6488.TWO ^TWII

//本機假伺服器: 回應兩個交易日之合成日線, 並記下收到之路徑
let paths = []
let ts = (day) => Date.parse(`${day}T01:00:00Z`) / 1000 //台北09:00
let body = {
    chart: {
        result: [{
            meta: { currency: 'TWD', gmtoffset: 28800 },
            timestamp: [ts('2020-01-02'), ts('2020-01-03')],
            indicators: {
                quote: [{ open: [10, 11], high: [12, 13], low: [9, 10], close: [11, 12], volume: [1000, 2000] }],
                adjclose: [{ adjclose: [5.5, 6] }],
            },
        }],
        error: null,
    },
}
let server = http.createServer((req, res) => {
    paths.push(req.url.split('?')[0])
    res.end(JSON.stringify(body))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
let opt = { endpoint: `http://127.0.0.1:${server.address().port}/v8/finance/chart/`, timeInterval: 0 }

//下載上櫃個股之日線(含兩端)
let rows = await downloadData('6488', '2020-01-01', '2020-01-31', { ...opt, market: 'TWO' })
console.log(paths[0])
// => /v8/finance/chart/6488.TWO
console.log(rows.length, rows[0].time, rows[0].CloseAdj)
// => 2 2020-01-02T00:00:00 5.5

server.close()
```

## Core

本套件是共用核心 [w-dwdata-yahoo](https://github.com/yuda-lyu/w-dwdata-yahoo) 之薄包裝：`WDwdataTwstock()` 回傳 `{ downloadData, saveData, syncData, getCode }`，本套件只提供台股之代號規則與 `opt.market`；其餘由核心提供。下列各項之完整說明以**核心之 README** 為準：

| 內容 | 核心之說明 |
|---|---|
| 資料來源(非官方介面，無服務保證)、使用條款 | [Data source](https://github.com/yuda-lyu/w-dwdata-yahoo#data-source) |
| 請求(`fetch`、轉址、代理) | [HTTP](https://github.com/yuda-lyu/w-dwdata-yahoo#http) |
| 回傳之列、欄位與清理規則 | [Rows](https://github.com/yuda-lyu/w-dwdata-yahoo#rows) |
| **還原價會隨日後之除權息回溯改變** | [Adjusted prices and retroactive change](https://github.com/yuda-lyu/w-dwdata-yahoo#adjusted-prices-and-retroactive-change) |
| 期間與換日 | [Time range and day boundary](https://github.com/yuda-lyu/w-dwdata-yahoo#time-range-and-day-boundary) |
| 回傳與錯誤語意(無資料回 `[]`、請求失敗回 `undefined`) | [Return values and errors](https://github.com/yuda-lyu/w-dwdata-yahoo#return-values-and-errors) |
| 重試、`Retry-After`、請求節制、停止 | [Retry and rate limit](https://github.com/yuda-lyu/w-dwdata-yahoo#retry-and-rate-limit) |
| 共用之選項(`opt` 之檢測與預設) | [Options](https://github.com/yuda-lyu/w-dwdata-yahoo#options) |
| `saveData` 之檔名、檔案內容與回傳 | [saveData](https://github.com/yuda-lyu/w-dwdata-yahoo#savedata) |
| `syncData` 之定時同步 | [syncData](https://github.com/yuda-lyu/w-dwdata-yahoo#syncdata) |

本套件之 dist(`main`)內嵌核心；核心之修正須待本套件重建發布才到達以 `main` 引用者。同一個 JavaScript 執行環境(同一 `globalThis`)內同時使用本套件與其他內嵌核心之套件時，共用同一個請求節制；`worker_threads` 之各執行緒與不同行程各自節制。

## Symbols

| 使用者給之代號 | 說明 | 送至來源之代號 |
|---|---|---|
| `2330` | 上市個股與 ETF：4 ~ 6 位數字，可接 1 個字母(如 `00878`、`006208`、`00631L`、`2882B`)；未帶後綴時依 `opt.market` 補上(預設 `.TW`) | `2330.TW` |
| `00631l` | 字母轉大寫 | `00631L.TW` |
| `2330.TW`、`2330.tw` | 帶後綴 `.TW`(上市) | `2330.TW` |
| `6488.TWO` | 帶後綴 `.TWO`(上櫃) | `6488.TWO` |
| `6488` 配 `opt.market: 'TWO'` | 未帶後綴者以 `opt.market` 決定 | `6488.TWO` |
| `^TWII` | 指數：`^` 接 1 ~ 8 個字母或數字；不加後綴，不受 `opt.market` 影響 | `^TWII` |

- 只收 ASCII，大小寫皆可(轉大寫)。格式不合(位數不對、含路徑與查詢字元、非 ASCII、非字串、美股代號等)即拋 `invalid symbol: must be a Taiwan stock code like '2330', '2330.TW', '6488.TWO' or '00878', or an index like '^TWII'`(訊息不帶輸入值)，先於任何連網。
- **上市與上櫃用錯後綴時，來源回 404，`downloadData` 回 `[]`(無資料)，不會自動改試另一個市場。**(2026-11-30 實測：`6488` 預設為上市，無資料。)
- `getCode(symbol, opt)` 可不連網取得送至來源之代號；`saveData` 之檔名為 `<該代號>.json`(如 `2330.TW.json`、`^TWII.json`)。

## Options

本套件之專屬選項只有 `market`，四個函數皆適用；其餘選項(`useEvents`、`useOpenBar`、`dayStart`、`fdData`、`endpoint`、重試與節制等)見核心之 [Options](https://github.com/yuda-lyu/w-dwdata-yahoo#options)。

| 選項 | 預設 | 意義 | 給了而無效，或讀取拋錯 |
|---|---|---|---|
| `market` | `'TW'` | 未帶後綴之個股與 ETF 所屬之市場：`'TW'`(上市)或 `'TWO'`(上櫃)；`undefined`、`null` 視為未給 | 拒絕 `invalid opt.market: must be one of 'TW', 'TWO'`(不改用預設：錯值會使資料靜默來自別處；指數亦檢測) |

代號已帶後綴而與 `opt.market` 不同者拒絕 `invalid opt.market: must be the same as the suffix of symbol`。上列拒絕皆先於任何連網、建立資料夾與寫檔：`getCode` 與 `syncData` 同步拋錯，`downloadData` 與 `saveData` 之 Promise reject。

讀取拋錯：`market` 由核心經 wsemi 之 `getOptReader` 只讀一次，取其自有屬性之描述子(`Object.getOwnPropertyDescriptor`；存取器另以 `opt` 為 `this` 呼叫其 getter 一次)，取描述子或 getter 拋錯即為讀取拋錯。Proxy 之各鍵只經 `getOwnPropertyDescriptor` 陷阱讀取，另為判定是否為一般物件觸發 `getPrototypeOf` 一次；`get` 陷阱不被諮詢，使用之值即描述子之值(1.0.2 起；1.0.1 時 `get` 陷阱拋錯亦拒)。

## Tests

`npm test`(只連本機之假伺服器，不連來源)。連網之手動核對：`node test/tools/liveNetwork.mjs`(約 6 個請求；全部通過離開碼 0；`--only N2` 只跑一案)。

## Known limitations

核心之限制見其 [Known limitations](https://github.com/yuda-lyu/w-dwdata-yahoo#known-limitations)。台股資料之限制屬來源之限制(2026-11-30 實測)，本套件原樣保留：

- 數值為單精度浮點之量級；同一日之 `AdjClose` 於期間不同之兩次請求間可差微小之量。
- **早期之成交量異常**：`2330.TW` 自 2000-01-04 起至 2009-01-19 之 1,447 列 `Volumn` 大於 1e10(最大約 4.5e11)，而 2010 年後最大為 1.7e8，量綱與其後不一致；使用早期成交量前須自行檢查。
- **補平盤零量列**：來源於部分休市日(日期集中於各年農曆春節前後)與停牌日補平盤零量列(`Open = High = Low = Close` 且 `Volumn = 0`)：`2330.TW` 全史 109 列(2000 ~ 2005 年共 94 列)；`0050.TW` 於 2025-06-11 ~ 2025-06-17 連續 5 列(同期有 4 比 1 分割)。本套件不剔除，使用端可自行判斷。
- **股票股利記為分割**：`2330.TW` 於 2000 ~ 2009 年之配股，來源記為 `splits`(如 `128:100`、`114.0867:100`，分子與分母可為非整數)；`saveData` 與 `useEvents` 原樣回傳。
- 個股與 ETF 只收 4 ~ 6 位數字加可選之 1 個字母之代號、後綴只收 `.TW` 與 `.TWO`(指數另依上表之 `^` 格式)；興櫃等其他板別、權證與債券是否可由來源取得未驗證。
- 全史之檔不小(實測 `2330.TW` 自 2000-01-04 共 6,688 列，約 1.8 MB；`^TWII` 自 1997-07-02 共 7,206 列，約 2.0 MB)；`opt.dayStart` 可縮小範圍。

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-dwdata-twstock/global.html).
