import {defineStore} from 'pinia'
import {ref} from 'vue'
import type {DialCodeOption,DictOption} from '../types/market'
import {storage} from '../utils/storage'
const fallbackKinds:DictOption[]=[{label:'供给',value:'supply',tag:'blue'},{label:'需求',value:'demand',tag:'orange'}]
const fallbackDialCodes:DialCodeOption[]=[{label:'+86',value:'86'},{label:'+852',value:'852'},{label:'+853',value:'853'},{label:'+886',value:'886'},{label:'+1',value:'1'},{label:'+44',value:'44'},{label:'+65',value:'65'},{label:'+61',value:'61'},{label:'+971',value:'971'}]
function readList<T>(key:string,fallback:T[]):T[]{const value=storage.get(key);return Array.isArray(value)&&value.length?value as T[]:fallback}
export const usePreferencesStore=defineStore('preferences',()=>{const kindOptions=ref(readList<DictOption>('market-kind-dict',fallbackKinds));const dialCodes=ref(readList<DialCodeOption>('market-phone-dial-code-dict',fallbackDialCodes));function setKindOptions(value:DictOption[]){kindOptions.value=value;storage.set('market-kind-dict',value)}function setDialCodes(value:DialCodeOption[]){dialCodes.value=value;storage.set('market-phone-dial-code-dict',value)}function kindLabel(value:unknown){return kindOptions.value.find(x=>String(x.value)===String(value))?.label??String(value??'')}return{kindOptions,dialCodes,setKindOptions,setDialCodes,kindLabel}})
