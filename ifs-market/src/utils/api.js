import { ref } from 'vue'
const configuredBase = import.meta.env.VITE_API_BASE || '/api'
let base = configuredBase
// #ifdef H5
if (import.meta.env.DEV) base = '/api'
// #endif
export function request(path, method = 'GET', data) {
  const url = base + '/market' + path
  return new Promise((resolve, reject) => uni.request({ url, method, data, header: { Authorization: `Bearer ${uni.getStorageSync('market-token') || ''}` }, success: ({statusCode, data:r}) => {
    if (statusCode === 200 && r.code === 200) return resolve(r.data)
    if(r.code===401){uni.removeStorageSync('market-token');uni.navigateTo({url:'/pages/login/index'})}
    const e=new Error(r.msg || '请求失败');uni.showToast({title:e.message,icon:'none'});reject(e)
  }, fail: (cause) => {const detail=cause?.errMsg||'';console.error('[market request failed]',url,detail,cause);const message=/domain list/i.test(detail)?'请求域名未配置，请将 api.baozenan.online 加入小程序 request 合法域名':detail||'网络连接失败，请检查网络和服务地址';const e=new Error(message);uni.showToast({title:message,icon:'none',duration:3500});reject(e)} }))
}
export function signedIn() { if(uni.getStorageSync('market-token'))return true;uni.navigateTo({url:'/pages/login/index'});return false }
export const queryString = q => Object.entries(q).filter(([,v])=>v!==''&&v!=null).map(([k,v])=>`${k}=${encodeURIComponent(v)}`).join('&')
export const statusLabel={pending:'待审核',active:'展示中',withdrawn:'已下架',rejected:'已驳回',expired:'已过期'}

// 供需类型字典（market_listing_kind）：用户端、后台、门户共用系统字典
const KIND_DICT_CACHE='market-kind-dict'
let kindDictPromise=null
const fallbackKindDict=[{label:'供给',value:'supply',tag:'blue'},{label:'需求',value:'demand',tag:'orange'}]
function normalizeKindDict(payload){const list=Array.isArray(payload)?payload:Array.isArray(payload?.rows)?payload.rows:Array.isArray(payload?.data)?payload.data:Array.isArray(payload?.data?.rows)?payload.data.rows:[];return list.map(item=>({label:item.dictLabel??item.dict_label??item.label,value:item.dictValue??item.dict_value??item.value,tag:item.listClass??item.list_class??item.tag??'',remark:item.remark||''})).filter(item=>item.value!=null&&item.label!=null)}
const cachedKindDict=normalizeKindDict(uni.getStorageSync(KIND_DICT_CACHE)||[])
const kindDict=ref(cachedKindDict.length?cachedKindDict:fallbackKindDict)
export function loadKindDict(force=false){if(!force&&kindDictPromise)return kindDictPromise;kindDictPromise=request('/dict/kinds').then(payload=>{const dict=normalizeKindDict(payload);if(dict.length){kindDict.value=dict;uni.setStorageSync(KIND_DICT_CACHE,dict)}return kindDict.value}).catch(()=>{kindDictPromise=null;if(!kindDict.value.length)kindDict.value=fallbackKindDict;return kindDict.value})}
export function getKindLabel(value){const hit=kindDict.value.find(x=>String(x.value)===String(value));return hit?hit.label:value}
export function getKindOptions(){return kindDict.value}

// 电话区号字典由 market_phone_dial_code 系统字典维护
const DIAL_CODE_DICT_CACHE='market-phone-dial-code-dict'
let dialCodeDictPromise=null
const fallbackDialCodes=[{label:'+86',value:'86'},{label:'+852',value:'852'},{label:'+853',value:'853'},{label:'+886',value:'886'},{label:'+1',value:'1'},{label:'+44',value:'44'},{label:'+65',value:'65'},{label:'+61',value:'61'},{label:'+971',value:'971'}]
function normalizeDialCodes(payload){const list=Array.isArray(payload)?payload:Array.isArray(payload?.rows)?payload.rows:Array.isArray(payload?.data)?payload.data:Array.isArray(payload?.data?.rows)?payload.data.rows:[];return list.map(item=>({label:item.dictLabel??item.dict_label??item.label,value:String(item.dictValue??item.dict_value??item.value??'').replace(/^\+/,'')})).filter(item=>item.label&&item.value)}
const cachedDialCodes=normalizeDialCodes(uni.getStorageSync(DIAL_CODE_DICT_CACHE)||[])
const dialCodeDict=ref(cachedDialCodes.length?cachedDialCodes:fallbackDialCodes)
export function loadDialCodeDict(force=false){if(!force&&dialCodeDictPromise)return dialCodeDictPromise;dialCodeDictPromise=request('/dict/phone-codes').then(payload=>{const dict=normalizeDialCodes(payload);if(dict.length){dialCodeDict.value=dict;uni.setStorageSync(DIAL_CODE_DICT_CACHE,dict)}else{dialCodeDictPromise=null}return dialCodeDict.value}).catch(()=>{dialCodeDictPromise=null;if(!dialCodeDict.value.length)dialCodeDict.value=fallbackDialCodes;return dialCodeDict.value})}
export function getDialCodeOptions(){return dialCodeDict.value}
