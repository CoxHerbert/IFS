import {createRouter,createWebHistory} from 'vue-router'
import {routes} from '@/router/routes'
import {setUnauthorizedHandler} from '@/api/client'
import {useAuthStore} from '@/stores/auth'
export const router=createRouter({history:createWebHistory(),scrollBehavior:()=>({top:0}),routes})
setUnauthorizedHandler(()=>{if(router.currentRoute.value.path!=='/pages/login/index')void router.push('/pages/login/index')})
router.beforeEach(to=>{if(to.path==='/pages/publish/index'&&!useAuthStore().isAuthenticated)return{path:'/pages/login/index',query:{redirect:to.fullPath}}})
export default router

