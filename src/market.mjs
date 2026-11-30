import isestr from 'wsemi/src/isestr.mjs'


//market, 本套件之市場描述(單一擁有者, 規則見sgud/rule/rulebook.md之W6): 台股代號之格式與轉換、市場後綴與opt.market; 下載、清理、還原、落檔、同步與選項之讀取由共用核心w-dwdata-yahoo提供
let PKG = 'w-dwdata-twstock'


//代號之格式(只收ASCII字母與數字, 先驗格式再轉大寫)
let RE_CODE = /^[0-9]{4,6}[A-Za-z]?$/ //個股與ETF之代號: 4~6位數字, 可接1個字母(如2330、00878、006208、00631L、2882B)
let RE_SUFFIX = /^(.+)\.(TW|TWO)$/i //帶市場後綴之代號: .TW為上市, .TWO為上櫃
let RE_INDEX = /^\^[A-Za-z0-9]{1,8}$/ //指數: '^'接1~8個字母或數字(如^TWII)


let MSG = 'invalid symbol: must be a Taiwan stock code like \'2330\', \'2330.TW\', \'6488.TWO\' or \'00878\', or an index like \'^TWII\''


/**
 * 將使用者給之台股代號轉為資料來源所用之代號(內部使用，由共用核心之四個函數呼叫，亦由getCode公開)。
 * 個股與ETF為4~6位數字接可選之1個字母(如'2330'、'00878'、'00631L')，可帶市場後綴'.TW'(上市)或'.TWO'(上櫃)，未帶後綴時由opt.market決定(預設'TW')，轉為'<代號>.<後綴>'；指數為'^'接1~8個字母或數字(如'^TWII')，不加後綴。大小寫皆可(轉為大寫)。
 * 代號格式不合即拋錯(訊息不帶輸入值)，代號之錯誤先於opt.market之錯誤。opt.market經view.strict取自核心之opt快照：undefined與null視為未給；給了而不是'TW'或'TWO'、或讀取拋錯即拋(不改用預設：錯值會使資料靜默來自別處)，任何代號皆檢測(含指數)；代號已帶後綴而與opt.market不同者拋錯；指數不受opt.market影響。後綴用錯時不自動改試另一個市場。
 *
 * @function normalizeSymbol
 * @param {String} symbol - 代號
 * @param {Object} view - 共用核心提供之opt快照讀取視圖{ rd, strict }
 * @returns {String} 回傳資料來源所用之代號
 */
let normalizeSymbol = (symbol, view) => {
    if (!isestr(symbol)) {
        throw new Error(MSG)
    }
    let isIndex = RE_INDEX.test(symbol)
    let base = ''
    let suffix = ''
    if (!isIndex) {
        let m = RE_SUFFIX.exec(symbol)
        base = m === null ? symbol : m[1]
        suffix = m === null ? '' : m[2].toUpperCase()
        if (!RE_CODE.test(base)) {
            throw new Error(MSG)
        }
    }
    let market = view.strict('market', null, (v) => v === 'TW' || v === 'TWO', 'one of \'TW\', \'TWO\'')
    if (isIndex) {
        return symbol.toUpperCase()
    }
    if (suffix !== '' && market !== null && market !== suffix) {
        throw new Error('invalid opt.market: must be the same as the suffix of symbol')
    }
    return `${base.toUpperCase()}.${suffix !== '' ? suffix : (market !== null ? market : 'TW')}`
}


//twMarket, 供共用核心之createDwdata使用之市場描述: pkg(警告訊息之前綴)、optKeys(市場專屬之opt鍵名, 由核心併入快照)、normalizeSymbol
let twMarket = {
    pkg: PKG,
    optKeys: ['market'],
    normalizeSymbol,
}


export { twMarket }
export default twMarket
