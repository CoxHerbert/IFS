import {createApp} from 'vue'
import {Alert,Button,Card,ConfigProvider,Form,Input} from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import App from './App.vue'
import router from './router'
import './style.css'
const app=createApp(App).use(router)
for(const component of [Alert,Button,Card,ConfigProvider,Form,Input])app.use(component)
app.mount('#app')
