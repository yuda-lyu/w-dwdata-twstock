import WDwdataTwstock from './src/WDwdataTwstock.mjs'


async function test() {

    let { saveData } = WDwdataTwstock()

    //name, 資料名稱分類(資料夾名)
    let name = 'tw50'

    //items, 上市個股、ETF、指數與上櫃個股(上櫃以後綴或market指定)
    let items = [
        { symbol: '2330' },
        { symbol: '00878' },
        { symbol: '^TWII' },
        { symbol: '6488', opt: { market: 'TWO' } },
    ]

    //逐一下載並整檔覆寫存檔(<fdData>/<name>/<代號>.json), 請求之間自動間隔至少700毫秒
    for (let { symbol, opt } of items) {
        let r = await saveData(name, symbol, {
            dayStart: '2020-01-01', //未給時為1900-01-01(全部歷史)
            fdData: './data',
            useShowLog: true,
            ...opt,
        })
        console.log(symbol, r.status, r.n, r.first, r.last)

        //429或403用盡重試、或429要求之等待超過opt.timeRetryMax時halted為true, 續送會延長封鎖, 應停止
        if (r.halted) {
            console.log('halted', r.kind)
            break
        }
    }

}
test()
    .catch((err) => {
        console.log(err)
    })
// get tw50 2330.TW [2020-01-01] -> [<UTC之明日>] downloading...
// get data for symbol[2330.TW] 2020-01-01 -> <UTC之明日> rows[<列數>] invalid[<剔除數>] openBar[<剔除數>] duplicate[<剔除數>]
// get tw50 2330.TW [2020-01-01] -> [<UTC之明日>] finish, rows[<列數>] 2020-01-02 ~ <末日>
// 2330 saved <列數> 2020-01-02 <末日>
// ...


//node g-saveData.mjs
