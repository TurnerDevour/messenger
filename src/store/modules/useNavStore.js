import {defineStore} from "pinia";
import {NAV_PERSIST_KEY} from "@/store/modules/persistKeys.js";

export const useNavStore = defineStore('navbarStore', () => {
    const tabIndex = ref(0)
    const language = ref('zh')

    const getActiveClass = (index) => {
        return index === Number(tabIndex.value) ? 'active' : ''
    }
    const handleTarget = (index) => {
        tabIndex.value = index // 更新 tabIndex 的值
    }

    const $reset = () => {
        tabIndex.value = 0 // 重置 tabIndex
        language.value = 'zh' // 重置 language
    }

    return {
        tabIndex,
        language,
        getActiveClass,
        handleTarget,
        $reset
    }
}, {
    persist: {
        enabled: true,
        strategies: [
            {
                key: NAV_PERSIST_KEY,
                storage: window.sessionStorage
            }
        ]
    }
})
