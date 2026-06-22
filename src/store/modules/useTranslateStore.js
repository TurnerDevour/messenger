import {defineStore} from 'pinia'
import {getSupportedLanguages} from '@/api/translate.js'
import {formatLanguages} from '@/utils/tools.js'
import {TRANSLATE_PERSIST_KEY} from '@/store/modules/persistKeys.js'

const defaultLangList = () => ({
    sourceLanguages: {},
    targetLanguages: {}
})

export const useTranslateStore = defineStore('translateStore', () => {
    const langList = ref(defaultLangList())
    const isLoaded = ref(false)
    let initPromise = null

    const formattedSourceLanguages = computed(() => formatLanguages(langList.value?.sourceLanguages || {}))
    const formattedTargetLanguages = computed(() => formatLanguages(langList.value?.targetLanguages || {}))

    const initSupportedLanguages = async (force = false) => {
        if (!force && isLoaded.value && Object.keys(langList.value?.sourceLanguages || {}).length > 0) {
            return langList.value
        }

        if (!force && initPromise) {
            return initPromise
        }

        initPromise = (async () => {
            try {
                const res = await getSupportedLanguages()
                if (res.status === 0) {
                    langList.value = {
                        sourceLanguages: res.data?.sourceLanguages || {},
                        targetLanguages: res.data?.targetLanguages || {}
                    }
                    isLoaded.value = true
                }
            } catch (e) {
                console.log(e)
            }
            return langList.value
        })()

        try {
            return await initPromise
        } finally {
            initPromise = null
        }
    }

    const $reset = () => {
        langList.value = defaultLangList()
        isLoaded.value = false
        initPromise = null
    }

    return {
        langList,
        isLoaded,
        formattedSourceLanguages,
        formattedTargetLanguages,
        initSupportedLanguages,
        $reset
    }
}, {
    persist: {
        enabled: true,
        strategies: [
            {
                key: TRANSLATE_PERSIST_KEY,
                storage: window.sessionStorage,
            }
        ]
    }
})

