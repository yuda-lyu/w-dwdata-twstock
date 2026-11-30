import createDwdata from 'w-dwdata-yahoo/src/createDwdata.mjs'
import { twMarket } from './market.mjs'


/**
 * 建立台股(上市、上櫃、ETF、指數)日線之下載、存檔、同步與取代號之函數。
 * 本套件為共用核心w-dwdata-yahoo之薄包裝：只提供台股之代號規則與opt.market；請求、重試、節制、清理、還原、落檔、同步與選項之檢測由核心提供，各函數之參數、回傳、錯誤語意與共用選項見核心之說明(https://github.com/yuda-lyu/w-dwdata-yahoo)。
 * downloadData(symbol, timeStart, timeEnd, opt)下載期間(含兩端，以交易所當地之日期)之日線並還原價格；saveData(name, symbol, opt)下載自opt.dayStart至今之全部日線並整檔覆寫存為<opt.fdData>/<name>/<代號>.json；syncData(name, symbol, opt)建立定時同步任務{ run, stop }；getCode(symbol, opt)不連網取得資料來源所用之代號。
 * 代號：個股與ETF為4~6位數字接可選之1個字母(如'2330'、'00878'、'00631L')，可帶'.TW'(上市)或'.TWO'(上櫃)，未帶後綴時依opt.market(預設'TW')補上；指數如'^TWII'。大小寫皆可。格式不合即拋(或reject)'invalid symbol: must be a Taiwan stock code like ...'，先於任何連網。
 * opt.market('TW'或'TWO')：給了而不是此二值、或讀取拋錯即拋(或reject)'invalid opt.market: must be one of 'TW', 'TWO''；代號已帶後綴而與之不同者拋'invalid opt.market: must be the same as the suffix of symbol'。四個函數皆適用。
 *
 * @function WDwdataTwstock
 * @returns {Object} 回傳物件 { downloadData, saveData, syncData, getCode }
 * @example
 *
 * import WDwdataTwstock from 'w-dwdata-twstock'
 *
 * let { downloadData, saveData, syncData, getCode } = WDwdataTwstock()
 * console.log(getCode('2330'))
 * // => '2330.TW'
 * console.log(getCode('6488', { market: 'TWO' }))
 * // => '6488.TWO'
 *
 */
let WDwdataTwstock = () => {
    return createDwdata(twMarket)
}


export default WDwdataTwstock
