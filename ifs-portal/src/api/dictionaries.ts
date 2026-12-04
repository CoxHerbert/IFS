import {marketApi,normalizeDict} from '@/api/market'
import {usePreferencesStore} from '@/stores/preferences'
import type {DictOption,DialCodeOption} from '@/types/market'
let kindsPromise:Promise<DictOption[]>|undefined,dialPromise:Promise<DialCodeOption[]>|undefined
export async function loadKindDict(force=false){const store=usePreferencesStore();if(!force&&kindsPromise)return kindsPromise;kindsPromise=marketApi.kinds().then(value=>{const rows=normalizeDict<DictOption>(value);if(rows.length)store.setKindOptions(rows);return store.kindOptions}).catch(()=>{kindsPromise=undefined;return store.kindOptions});return kindsPromise}
export async function loadDialCodeDict(force=false){const store=usePreferencesStore();if(!force&&dialPromise)return dialPromise;dialPromise=marketApi.dialCodes().then(value=>{const rows=normalizeDict<DialCodeOption>(value);if(rows.length)store.setDialCodes(rows);return store.dialCodes}).catch(()=>{dialPromise=undefined;return store.dialCodes});return dialPromise}

