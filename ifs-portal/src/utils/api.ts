export {request,queryString,statusLabel} from '../api/client'
export {marketApi,normalizeDict} from '../api/market'
export {loadKindDict,loadDialCodeDict} from '../api/dictionaries'
export {usePreferencesStore} from '../stores/preferences'
export {useAuthStore} from '../stores/auth'

export {signedIn} from '../api/client'
import {usePreferencesStore} from '../stores/preferences'
export function getKindOptions(){return usePreferencesStore().kindOptions}
export function getKindLabel(value:unknown){return usePreferencesStore().kindLabel(value)}
export function getDialCodeOptions(){return usePreferencesStore().dialCodes}
