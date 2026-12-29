import {defineConfig,loadEnv} from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'
export default defineConfig(({mode})=>{const env=loadEnv(mode,process.cwd(),'');return{
 plugins:[vue()],resolve:{alias:{'@':path.resolve(process.cwd(),'src')}},
 server:{host:'0.0.0.0',port:5174,proxy:{'/api':{target:env.SKY_API_TARGET||'http://localhost:8080',changeOrigin:true,rewrite:path=>path.replace(/^\/api/,'')}}}
}})
