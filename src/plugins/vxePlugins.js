import {
    VxeUI,
    VxeTooltip,
} from 'vxe-pc-ui'

import {
    VxeTable,
    VxeColumn,
    VxeToolbar
} from 'vxe-table'

// 导入主题变量，也可以重写主题变量
import 'vxe-pc-ui/styles/cssvar.scss'
import 'vxe-table/styles/cssvar.scss'

// 导入默认的语言
import zhCN from 'vxe-pc-ui/lib/language/zh-CN'

VxeUI.setI18n('zh-CN', zhCN)
VxeUI.setLanguage('zh-CN')

// 注册组件
VxeUI.component(VxeTooltip)
VxeUI.component(VxeTable)
VxeUI.component(VxeColumn)
VxeUI.component(VxeToolbar)

export default {
    install(app) {
        app.use(VxeUI)
    }
}
