//連網實測(手動執行, 不在npm test內): 以資料來源之公開介面(非官方, 無服務保證)核對台股之代號規則與資料, 以固定之歷史區間斷言筆數與首末日
//用法(於套件根): node test/tools/liveNetwork.mjs [--only N2]
//只送代號與期間; 全部約6個請求, 依共用核心之節制(任兩次請求之送出至少相隔700毫秒)
//各請求之結果(kind、httpStatus、attempts)取自onTrace之result與done事件並印出, 供觀察請求是否被擋(blocked、rateLimited)
//全部通過離開碼0, 有失敗(含斷網、被擋)離開碼1; 不寫任何檔
//規格: sgud/rule/rulebook.md 之 W6、TW3 與〈站點與判準〉; 換日、還原與事件之共用規則見核心帳本之W1、W3、W4
import assert from 'assert'
import WDwdataTwstock from '../../src/WDwdataTwstock.mjs'


let { downloadData } = WDwdataTwstock()

//obs, 各請求之觀察(由onTrace之事件取得)
let obs = []
let tracer = (label, events = []) => {
    return {
        onTrace: (e) => {
            events.push(e)
            if (e.type === 'result') {
                obs.push(`${label} attempt[${e.n}] kind[${e.kind}] status[${e.httpStatus}]`)
            }
            if (e.type === 'done') {
                obs.push(`${label} done kind[${e.kind}] attempts[${e.attempts}]`)
            }
        },
    }
}

let cases = []
let it = (name, fn) => cases.push({ name, fn })

it('N1 2330(台積電) 2020-01: 15個交易日(含農曆春節休市), 首日2020-01-02、末日2020-01-31; 各列之欄位與還原之一致性', async () => {
    //2020-01-21 ~ 2020-01-29為農曆春節休市, 其餘平日15天
    let rows = await downloadData('2330', '2020-01-01', '2020-01-31', tracer('N1'))
    assert.ok(Array.isArray(rows), '取不到資料(斷網或被擋, 見觀察之kind)')
    assert.strictEqual(rows.length, 15)
    assert.strictEqual(rows[0].time, '2020-01-02T00:00:00')
    assert.strictEqual(rows[14].time, '2020-01-31T00:00:00')
    assert.ok(!rows.some((v) => v.time >= '2020-01-21T00:00:00' && v.time <= '2020-01-29T00:00:00'))
    for (let k = 0; k < rows.length; k++) {
        let r = rows[k]
        assert.ok([r.Open, r.High, r.Low, r.Close, r.AdjClose, r.OpenAdj, r.HighAdj, r.LowAdj, r.CloseAdj].every((v) => Number.isFinite(v) && v > 0))
        assert.ok(r.High >= Math.max(r.Open, r.Close) && r.Low <= Math.min(r.Open, r.Close))
        assert.ok(r.Volumn > 0)
        assert.strictEqual(r.CloseAdj, r.AdjClose)
        assert.ok(Math.abs(r.OpenAdj / r.Open - r.AdjClose / r.Close) < 1e-9)
        //其後有除息, 故還原收盤低於收盤
        assert.ok(r.AdjClose / r.Close > 0.8 && r.AdjClose / r.Close < 1)
        if (k > 0) {
            assert.ok(r.time > rows[k - 1].time)
        }
    }
})

it('N2 2330.TW 2020-03: 22個交易日, 除息一筆(2020-03-19, 2.5元)', async () => {
    let r = await downloadData('2330.TW', '2020-03-01', '2020-03-31', { useEvents: true, ...tracer('N2') })
    assert.ok(r !== undefined, '取不到資料(斷網或被擋, 見觀察之kind)')
    assert.strictEqual(r.rows.length, 22)
    assert.strictEqual(r.rows[0].time, '2020-03-02T00:00:00')
    assert.strictEqual(r.rows[21].time, '2020-03-31T00:00:00')
    assert.deepStrictEqual(r.dividends, [{ date: '2020-03-19', amount: 2.5 }])
    assert.deepStrictEqual(r.splits, [])
})

it('N3 指數^TWII與上櫃6488.TWO(opt.market)2020-01-01 ~ 2020-01-14共9日; 不存在之代號0000回[](404); 0050於2025-06-11之4比1分割', async () => {
    let g = await downloadData('^TWII', '2020-01-01', '2020-01-14', tracer('N3a'))
    assert.ok(Array.isArray(g), '取不到資料(斷網或被擋, 見觀察之kind)')
    assert.deepStrictEqual([g.length, g[0].time, g[8].time], [9, '2020-01-02T00:00:00', '2020-01-14T00:00:00'])
    let a = await downloadData('6488', '2020-01-01', '2020-01-14', { market: 'TWO', ...tracer('N3b') })
    assert.deepStrictEqual([a.length, a[0].time, a[8].time], [9, '2020-01-02T00:00:00', '2020-01-14T00:00:00'])
    let evs = []
    let d = await downloadData('0000', '2020-01-01', '2020-01-14', tracer('N3c', evs))
    let result = evs.find((e) => e.type === 'result')
    let done = evs.find((e) => e.type === 'done')
    assert.deepStrictEqual([d, result.kind, result.httpStatus, done.attempts], [[], 'notFound', 404, 1])
    let s = await downloadData('0050', '2025-06-02', '2025-06-25', { useEvents: true, ...tracer('N3d') })
    assert.deepStrictEqual(s.splits, [{ date: '2025-06-11', numerator: 4, denominator: 1, splitRatio: '4:1' }])
    //價格已依分割調整: 分割前後之收盤皆約45
    let c = (day) => s.rows.find((v) => v.time === `${day}T00:00:00`).Close
    assert.ok(c('2025-06-10') > 40 && c('2025-06-10') < 55 && c('2025-06-18') > 40 && c('2025-06-18') < 55)
})


let main = async () => {
    let only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null
    let nRun = 0
    let nFail = 0
    for (let c of cases) {
        if (only !== null && !c.name.startsWith(`${only} `)) {
            continue
        }
        nRun++
        try {
            await c.fn()
            console.log(`ok   ${c.name}`)
        }
        catch (err) {
            nFail++
            console.log(`FAIL ${c.name}`)
            console.log(`     ${err.message}`)
        }
    }
    console.log('observations:')
    for (let l of obs) {
        console.log(`  ${l}`)
    }
    if (nRun === 0) {
        console.log('no case matched --only')
    }
    process.exitCode = nRun === 0 || nFail > 0 ? 1 : 0
}
main()
