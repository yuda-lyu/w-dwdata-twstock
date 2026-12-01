import assert from 'assert'
import * as market from '../src/market.mjs'
import WDwdataTwstock from '../src/WDwdataTwstock.mjs'


//規格: sgud/rule/rulebook.md 之 W6(代號之格式與轉換、市場後綴、opt.market; 格式不合於連網前拋錯, 訊息不帶輸入值)
//經本套件之入口getCode(真實之共用核心, 不連網)驗市場描述

let MSG = 'invalid symbol: must be a Taiwan stock code like \'2330\', \'2330.TW\', \'6488.TWO\' or \'00878\', or an index like \'^TWII\''
let MSG_MARKET = 'invalid opt.market: must be one of \'TW\', \'TWO\''
let MSG_CONFLICT = 'invalid opt.market: must be the same as the suffix of symbol'
let MSG_OPT = 'invalid opt: must be a readable object'

//getCode, 本套件之getCode
let getCode = (s, opt) => WDwdataTwstock().getCode(s, opt)

//revoked, 已撤銷之Proxy
let revoked = () => {
    let p = Proxy.revocable({}, {})
    p.revoke()
    return p.proxy
}

//throwsMarket, 讀取market即拋錯之opt
let throwsMarket = () => {
    let o = {}
    Object.defineProperty(o, 'market', {
        get: () => {
            throw new Error('boom')
        },
    })
    return o
}

//trapMarket, 目標之market為TWO之Proxy, 讀market時指定之陷阱(getOwnPropertyDescriptor或get)拋錯
let trapMarket = (trap) => {
    return new Proxy({ market: 'TWO' }, {
        [trap]: (t, k) => {
            if (k === 'market') {
                throw new Error('boom')
            }
            return trap === 'get' ? t[k] : Reflect.getOwnPropertyDescriptor(t, k)
        },
    })
}


describe('unit-market', function() {

    it('M1 市場描述: 套件名、市場專屬之鍵market、normalizeSymbol', function() {
        //W6之單一擁有者: market.mjs匯出之市場描述
        let m = market.twMarket
        assert.ok(m, 'market.twMarket須存在')
        assert.deepStrictEqual(Object.keys(m), ['pkg', 'optKeys', 'normalizeSymbol'])
        assert.strictEqual(m.pkg, 'w-dwdata-twstock')
        assert.deepStrictEqual(m.optKeys, ['market'])
        assert.strictEqual(typeof m.normalizeSymbol, 'function')
        assert.strictEqual(market.default, m)
    })

    it('M2 個股與ETF: 4~6位數字接可選之1個字母; 未帶後綴補.TW; 帶.TW或.TWO(大小寫皆可)原樣保留; 英文字母轉大寫', function() {
        let cases = [
            ['2330', '2330.TW'],
            ['2330.TW', '2330.TW'],
            ['2330.tw', '2330.TW'],
            ['2330.TWO', '2330.TWO'],
            ['2330.two', '2330.TWO'],
            ['6488.TWO', '6488.TWO'],
            ['00878', '00878.TW'],
            ['006208', '006208.TW'],
            ['00631L', '00631L.TW'],
            ['00631l', '00631L.TW'],
            ['00679B.TWO', '00679B.TWO'],
            ['2882B', '2882B.TW'],
            ['9999', '9999.TW'],
            ['0050', '0050.TW'],
            ['123456', '123456.TW'],
            ['123456B', '123456B.TW'],
        ]
        for (let [s, code] of cases) {
            assert.strictEqual(getCode(s), code, s)
            assert.strictEqual(getCode(s, {}), code, s)
        }
        assert.strictEqual(getCode('2330', null), '2330.TW') //opt為null視為未給
    })

    it('M3 指數: 脫字號接1~8個字母或數字(轉大寫), 不加後綴', function() {
        for (let [s, code] of [['^TWII', '^TWII'], ['^twii', '^TWII'], ['^TWOII', '^TWOII'], ['^ABCDEFGH', '^ABCDEFGH'], ['^A', '^A'], ['^tw50', '^TW50'], ['^12345678', '^12345678']]) {
            assert.strictEqual(getCode(s), code, s)
        }
    })

    it('M4 opt.market: 未帶後綴者依之補上(預設TW); 指數不受影響; 讀取拋錯(存取器之getter、Proxy之getOwnPropertyDescriptor陷阱)即拒, Proxy之get陷阱不被諮詢; opt本身不可讀即拒', function() {
        assert.strictEqual(getCode('6488', { market: 'TWO' }), '6488.TWO')
        assert.strictEqual(getCode('6488', { market: 'TW' }), '6488.TW')
        assert.strictEqual(getCode('6488', {}), '6488.TW')
        assert.strictEqual(getCode('6488', { market: null }), '6488.TW')
        assert.strictEqual(getCode('6488', { market: undefined }), '6488.TW')
        //帶後綴且與market相同
        assert.strictEqual(getCode('6488.TWO', { market: 'TWO' }), '6488.TWO')
        assert.strictEqual(getCode('2330.tw', { market: 'TW' }), '2330.TW')
        //指數
        assert.strictEqual(getCode('^TWII', { market: 'TWO' }), '^TWII')
        //market讀取拋錯即拒(不改用預設), 任何代號皆然; 讀取指取自有屬性之描述子(存取器另呼叫其getter一次), 故存取器之getter或Proxy之getOwnPropertyDescriptor陷阱拋錯即讀取拋錯
        for (let s of ['2330', '2330.TW', '^TWII']) {
            assert.throws(() => getCode(s, throwsMarket()), (err) => err.message === MSG_MARKET, s)
            assert.throws(() => getCode(s, trapMarket('getOwnPropertyDescriptor')), (err) => err.message === MSG_MARKET, `gOPD ${s}`)
        }
        //market只經描述子讀一次: Proxy之get陷阱不被諮詢, 使用之值即描述子之值(TWO)
        assert.strictEqual(getCode('6488', trapMarket('get')), '6488.TWO')
        //opt本身不可讀即拒(共用核心)
        assert.throws(() => getCode('2330', revoked()), (err) => err.message === MSG_OPT)
    })

    it('M5 opt.market無效或與後綴不符即拋(固定訊息、不帶輸入值); 代號格式之錯誤先於opt.market之錯誤', function() {
        for (let v of ['tw', 'two', 'XX', '', 5, true, false, 0, {}, [], 'SECRET-xyz']) {
            assert.throws(() => getCode('2330', { market: v }), (err) => {
                assert.strictEqual(err.message, MSG_MARKET)
                return true
            })
            //指數亦檢測(無效之值不因不適用而被放過)
            assert.throws(() => getCode('^TWII', { market: v }), (err) => err.message === MSG_MARKET)
            assert.throws(() => getCode('2330.TW', { market: v }), (err) => err.message === MSG_MARKET)
        }
        assert.throws(() => getCode('2330.TW', { market: 'TWO' }), (err) => err.message === MSG_CONFLICT)
        assert.throws(() => getCode('2330.two', { market: 'TW' }), (err) => err.message === MSG_CONFLICT)
        //代號格式無效者拋代號之訊息, 不論opt.market是否有效或可讀
        assert.throws(() => getCode('AAPL', { market: 'XX' }), (err) => err.message === MSG)
        assert.throws(() => getCode('AAPL', throwsMarket()), (err) => err.message === MSG)
    })

    it('M6 格式不合即拋錯(固定訊息、不帶輸入值): 位數、字母、後綴、路徑或查詢字元、非字串、非ASCII', function() {
        let bads = [
            '', ' ', ' 2330', '2330 ', '23 30', '233', '2330000', '23300000', '2330LL', '23A0', 'A2330', '2330A1',
            '2330.', '.TW', '2330.T', '2330.TWX', '2330.TW.TW', '2330.TW.TWO', '2330..TW', '2330.TW ', ' 2330.TW', '2330-TW', '2330_TW',
            '^', '^TOOLONGXYZ', '^ABCDEFGHI', '^TW II', '^^TWII', '2330^',
            '23/30', '2330/../x', '2330?x=1', '2330#1', '2330%20', '2330\\x', '2330\n',
            'AAPL', 'BRK.B', 'BRK-B', 'AAPL.TW',
            '２３３０', '2330١', '233Ｏ',
            null, undefined, 2330, {}, [], true, () => '2330',
        ]
        for (let s of bads) {
            assert.throws(() => getCode(s), (err) => {
                assert.strictEqual(err.message, MSG)
                return true
            }, JSON.stringify(s))
        }
        //訊息不帶輸入值
        assert.throws(() => getCode('SECRET/TOKEN?x'), (err) => !err.message.includes('SECRET'))
    })

})
