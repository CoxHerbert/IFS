import {computed,ref} from 'vue'
import {defineStore} from 'pinia'
import type {MarketProfile} from '../types/market'
import {storage} from '../utils/storage'
export const useAuthStore=defineStore('auth',()=>{const token=ref<string>(storage.get('market-token')||'');const profile=ref<MarketProfile|null>(null);const isAuthenticated=computed(()=>!!token.value);function setToken(value:string){token.value=value;storage.set('market-token',value)}function setProfile(value:MarketProfile|null){profile.value=value}function logout(){token.value='';profile.value=null;storage.remove('market-token')}return{token,profile,isAuthenticated,setToken,setProfile,logout}})
