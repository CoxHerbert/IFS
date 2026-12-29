import {createRouter,createWebHistory} from 'vue-router'
const router=createRouter({history:createWebHistory(),scrollBehavior:()=>({top:0}),routes:[
 {path:'/',component:()=>import('@/pages/birds/home.vue')},
 {path:'/draw',component:()=>import('@/pages/birds/index.vue')},
 {path:'/fly',component:()=>import('@/pages/birds/fly.vue')},
 {path:'/login',redirect:'/draw'},
 {path:'/sky',redirect:'/'},{path:'/sky/draw',redirect:'/draw'},{path:'/sky/fly',redirect:to=>({path:'/fly',query:to.query})},
 {path:'/pages/birds/index',redirect:'/draw'},{path:'/pages/login/index',redirect:'/login'},
 {path:'/:pathMatch(.*)*',redirect:'/'}
]})
export default router
