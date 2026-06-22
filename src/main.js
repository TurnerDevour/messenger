import {createApp} from 'vue'
import App from './App.vue'
import router from './router/index.js'
import pinia from './store/index.js'
import VxePlugins from "./plugins/vxePlugins.js";

import SvgIcon from "@/components/SvgIcon/index.vue"
import Dialog from '@/components/Dialog/index.vue'
import Drawer from "@/components/Drawer/index.vue";
import Pagination from '@/components/Pagination/index.vue'
import OverflowTooltip from '@/components/OverflowTooltip/index.vue'

import './assets/scss/reset.scss'
import './assets/scss/tailwind.css'
import 'element-plus/theme-chalk/src/index.scss'
import "virtual:svg-icons-register";
import './permission.js'

const app = createApp(App)
app.component('SvgIcon', SvgIcon)
app.component('Pagination', Pagination)
app.component('CustomDialog', Dialog)
app.component('CustomDrawer', Drawer)
app.component('OverflowTooltip', OverflowTooltip)

app.use(router)
    .use(pinia)
    .use(VxePlugins)
    .mount('#app')
