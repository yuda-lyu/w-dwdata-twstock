import assert from 'assert'
import fs from 'fs'
import http from 'http'
import net from 'net'
import path from 'path'
import WDwdataTwstock from '../src/WDwdataTwstock.mjs'
import fx, { days, chartBody } from './tools/fixture.mjs'


//規格: sgud/rule/rulebook.md 之 W6(代號、opt.market: 四入口一致、讀取失敗與無效值皆先於連網即拒)、TW1(薄包裝之接線: 四入口皆經真實之共用核心)
//四入口各一接線案, 皆經真實之共用核心w-dwdata-yahoo(不用替身)與本機假伺服器; 對外之連線一律擋下(含修前版與變異退回預設網址之情形)

let fdRoot = path.resolve('./test/_tmp/api-entrances')

let MSG_MARKET = 'invalid opt.market: must be one of \'TW\', \'TWO\''
let MSG_CONFLICT = 'invalid opt.market: must be the same as the suffix of symbol'


//connectReal與violations, 擋下非本機之連線(http、https與fetch皆經net.Socket.prototype.connect)
let LOCAL = new Set(['127.0.0.1', '::1', 'localhost'])
let connectReal = net.Socket.prototype.connect
let violations = []

let connectGuard = function(...args) {
    let a = Array.isArray(args[0]) ? args[0][0] : args[0]
    let host = null
    if (typeof a === 'object' && a !== null) {
        host = a.path ? null : (a.host || 'localhost')
    }
    else if (typeof a === 'number') {
        host = typeof args[1] === 'string' ? args[1] : 'localhost'
    }
    if (host !== null && !LOCAL.has(host)) {
        violations.push(host)
        process.nextTick(() => this.destroy(new Error('blocked non-local connection')))
        return this
    }
    return connectReal.apply(this, args)
}


//createServer, 本機假來源伺服器(埠由作業系統配發): 依序回應已排入之回應本體, 用完回410(使多出之請求現形); reqs記各請求之網址路徑
let createServer = async () => {
    let st = { script: [], reqs: [] }
    let server = http.createServer((req, res) => {
        st.reqs.push(req.url)
        let b = st.script.shift()
        res.writeHead(b === undefined ? 410 : 200, { 'Content-Type': 'application/json' })
        res.end(b === undefined ? '' : JSON.stringify(b))
    })
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    return {
        url: `http://127.0.0.1:${server.address().port}/v8/finance/chart/`,
        reqs: () => st.reqs,
        push: (...bodies) => {
            st.script.push(...bodies)
        },
        reset: () => {
            st.script = []
            st.reqs = []
        },
        close: async () => {
            server.closeAllConnections()
            await new Promise((resolve) => server.close(resolve))
        },
    }
}


let rejected = async (p) => {
    try {
        await p
    }
    catch (err) {
        return err
    }
    assert.fail('Missing expected rejection')
}


describe('api-entrances', function() {
    let server = null

    //opt, 本機假伺服器、不節制、不重試、存檔至暫存夾
    let mk = (x = {}) => ({ endpoint: server.url, timeInterval: 0, retryTimes: 0, fdData: fdRoot, ...x })

    //checkUrl, 第k個請求之代號段
    let checkUrl = (k, segment) => {
        let u = server.reqs()[k]
        assert.ok(typeof u === 'string' && u.startsWith(`/v8/finance/chart/${segment}?period1=`), `${segment}: ${u}`)
    }

    before(async function() {
        net.Socket.prototype.connect = connectGuard
        server = await createServer()
        fs.rmSync(fdRoot, { recursive: true, force: true })
    })

    beforeEach(function() {
        server.reset()
    })

    after(async function() {
        await server.close()
        fs.rmSync(fdRoot, { recursive: true, force: true })
        net.Socket.prototype.connect = connectReal
        assert.deepStrictEqual(violations, [], '本檔不得連出本機')
    })

    it('E1 getCode: WDwdataTwstock()回傳四入口; getCode依台股規則回傳資料來源所用之代號, 不連網', function() {
        //TW1: 對外介面
        let d = WDwdataTwstock()
        assert.deepStrictEqual(Object.keys(d), ['downloadData', 'saveData', 'syncData', 'getCode'])
        for (let [symbol, opt, code] of fx.urlCases) {
            assert.strictEqual(d.getCode(symbol, opt), code, symbol)
        }
        assert.strictEqual(d.getCode('2330'), '2330.TW')
        assert.strictEqual(server.reqs().length, 0)
    })

    it('E2 downloadData: 網址之代號段為正規化後之代號(補.TW、opt.market、後綴原樣、指數), 回傳日線', async function() {
        let d = WDwdataTwstock()
        for (let [symbol, opt, , segment] of fx.urlCases) {
            server.reset()
            server.push(chartBody(segment))
            let rows = await d.downloadData(symbol, days[0], days[2], mk(opt))
            assert.deepStrictEqual(rows.map((r) => r.time), days.map((v) => `${v}T00:00:00`), symbol)
            assert.strictEqual(server.reqs().length, 1)
            checkUrl(0, segment)
        }
    })

    it('E3 saveData: 檔名與回傳之code、檔內之code皆為正規化後之代號, 網址同', async function() {
        let d = WDwdataTwstock()
        for (let [symbol, opt, code, fileName] of fx.fileCases) {
            server.reset()
            server.push(chartBody(code))
            let res = await d.saveData('e3', symbol, mk(opt))
            let fp = path.join(fdRoot, 'e3', fileName)
            assert.deepStrictEqual([res.status, res.code, res.fp, res.n], ['saved', code, fp, 3], symbol)
            assert.strictEqual(JSON.parse(fs.readFileSync(fp, 'utf8')).code, code)
            checkUrl(0, encodeURIComponent(code))
        }
    })

    it('E4 syncData: run之首輪以正規化後之代號請求並存檔', async function() {
        let d = WDwdataTwstock()
        server.push(chartBody('6488.TWO'))
        let resolve = null
        let done = new Promise((_resolve) => {
            resolve = _resolve
        })
        let task = d.syncData('e4', '6488', mk({
            market: 'TWO',
            onTrace: (e) => {
                if (e.type === 'syncDone') {
                    resolve(e)
                }
            },
        }))
        task.run()
        let e = await done
        task.stop()
        assert.strictEqual(e.status, 'saved')
        assert.strictEqual(server.reqs().length, 1)
        checkUrl(0, '6488.TWO')
        let fp = path.join(fdRoot, 'e4', '6488.TWO.json')
        assert.strictEqual(JSON.parse(fs.readFileSync(fp, 'utf8')).code, '6488.TWO')
    })

    //refused, 四入口皆以同一訊息拒絕(Promise者reject, 同步者throw), 不連網、不建夾
    let refused = async (name, symbol, opt, msg) => {
        let d = WDwdataTwstock()
        server.reset()
        //腳本備妥合格之回應: 若被放行, 請求會成功而使斷言失敗
        server.push(chartBody('2330.TW'), chartBody('2330.TW'))
        assert.throws(() => d.getCode(symbol, opt), (err) => err.message === msg, `getCode ${name}`)
        assert.throws(() => d.syncData(name, symbol, opt), (err) => err.message === msg, `syncData ${name}`)
        let p1 = d.downloadData(symbol, days[0], days[2], opt)
        assert.ok(p1 instanceof Promise)
        assert.strictEqual((await rejected(p1)).message, msg, `downloadData ${name}`)
        let p2 = d.saveData(name, symbol, opt)
        assert.ok(p2 instanceof Promise)
        assert.strictEqual((await rejected(p2)).message, msg, `saveData ${name}`)
        assert.strictEqual(server.reqs().length, 0, name)
        assert.strictEqual(fs.existsSync(path.join(fdRoot, name)), false, name)
    }

    it('E5 opt.market給了而無效、或與代號之後綴不符: 四入口皆拒, 不連網、不建夾', async function() {
        let k = 0
        for (let market of ['tw', 'XX', '', 5, true]) {
            await refused(`e5-${k++}`, '2330', mk({ market }), MSG_MARKET)
        }
        await refused(`e5-${k++}`, '^TWII', mk({ market: 'XX' }), MSG_MARKET)
        await refused(`e5-${k++}`, '2330.TW', mk({ market: 'TWO' }), MSG_CONFLICT)
        await refused(`e5-${k++}`, '6488.TWO', mk({ market: 'TW' }), MSG_CONFLICT)
    })

    it('E6 opt.market讀取拋錯(存取器之getter、Proxy之getOwnPropertyDescriptor陷阱): 四入口皆拒(不改用預設市場), 不連網、不建夾', async function() {
        //W6: market只經自有屬性之描述子讀一次(存取器呼叫其getter一次), 取描述子或getter拋錯即讀取拋錯
        let getter = mk()
        Object.defineProperty(getter, 'market', {
            enumerable: true,
            get: () => {
                throw new Error('boom')
            },
        })
        await refused('e6-getter', '2330', getter, MSG_MARKET)
        //Proxy只觸發getOwnPropertyDescriptor陷阱(get陷阱不被諮詢, 見unit-market M4), 故讀取拋錯為該陷阱拋錯; 目標之market為合格之TWO, 若被放行則以TWO下載
        let trap = new Proxy(mk({ market: 'TWO' }), {
            getOwnPropertyDescriptor: (t, k) => {
                if (k === 'market') {
                    throw new Error('boom')
                }
                return Reflect.getOwnPropertyDescriptor(t, k)
            },
        })
        await refused('e6-proxy', '6488', trap, MSG_MARKET)
    })

})
