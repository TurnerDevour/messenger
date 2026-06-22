import {createI18n} from 'vue-i18n'
import zh from './locales/zh'
import en from './locales/en'


const i18n = createI18n({
    legacy: false, // 组合式API
    locale: 'zh', // 设置默认语言
    messages: {
        zh,
        en
    }
})

export default i18n