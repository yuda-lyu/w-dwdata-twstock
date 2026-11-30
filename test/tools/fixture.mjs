//fixture, 台股之測試夾具: 市場常數與本機假伺服器用之圖表回應(合成)
let fixture = {
    gmtoffset: 28800, //來源回應之meta.gmtoffset(秒)
    tzName: 'Asia/Taipei',
    currency: 'TWD',
    openHm: '09:00', //當地開盤時刻(合成之時間戳用)
    //代號之接線案: [使用者給之代號, opt, 資料來源所用之代號, 網址路徑中之代號段(encodeURIComponent後)]
    urlCases: [
        ['2330', {}, '2330.TW', '2330.TW'],
        ['6488', { market: 'TWO' }, '6488.TWO', '6488.TWO'],
        ['00631l', {}, '00631L.TW', '00631L.TW'],
        ['2330.two', {}, '2330.TWO', '2330.TWO'],
        ['^twii', { market: 'TWO' }, '^TWII', '%5ETWII'],
    ],
    //存檔之接線案: [使用者給之代號, opt, 資料來源所用之代號, 檔名]
    fileCases: [
        ['00878', {}, '00878.TW', '00878.TW.json'],
        ['6488', { market: 'TWO' }, '6488.TWO', '6488.TWO.json'],
        ['^twii', {}, '^TWII', '^TWII.json'],
    ],
}


//days, 合成回應之三個交易日(2020-01-02、01-03、01-06)
let days = ['2020-01-02', '2020-01-03', '2020-01-06']


//chartBody, 資料來源之回應本體(合成): 各列之開、收、高、低、量與還原收盤皆隨序號改變
let chartBody = (code) => {
    let ts = days.map((d) => Date.parse(`${d}T${fixture.openHm}:00Z`) / 1000 - fixture.gmtoffset)
    let k = [0, 1, 2]
    return {
        chart: {
            result: [{
                meta: { symbol: code, currency: fixture.currency, exchangeTimezoneName: fixture.tzName, gmtoffset: fixture.gmtoffset },
                timestamp: ts,
                indicators: {
                    quote: [{
                        open: k.map((i) => 100 + i * 10),
                        high: k.map((i) => 105 + i * 10),
                        low: k.map((i) => 99 + i * 10),
                        close: k.map((i) => 101 + i * 10),
                        volume: k.map((i) => 1000 + i),
                    }],
                    adjclose: [{ adjclose: k.map((i) => 90 + i * 9) }],
                },
            }],
            error: null,
        },
    }
}


export { days, chartBody }
export default fixture
