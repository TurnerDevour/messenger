import {defineStore} from 'pinia'
import {ref} from 'vue'
import {getAccountSettings} from "@/api/tenantAccount.js";

export const useUserConfigStore = defineStore('userConfig', () => {
    const isRemindVoiceOpen = ref(true)
    const sessionListDisplaySettings = ref({
        showRemarkName: 1,
        showCustomerTags: 1,
        showSocialAccount: 1,
        showCsrName: 1,
    })

    const normalizeSessionListDisplaySettings = (settings = {}) => ({
        showRemarkName: settings.showRemarkName ?? 1,
        showCustomerTags: settings.showCustomerTags ?? 1,
        showSocialAccount: settings.showSocialAccount ?? 1,
        showCsrName: settings.showCsrName ?? 1,
    })

    const setIsRemindVoiceOpen = (val) => {
        isRemindVoiceOpen.value = val
    }

    const setSessionListDisplaySettings = (settings = {}) => {
        sessionListDisplaySettings.value = normalizeSessionListDisplaySettings(settings)
    }

    const fetchSessionListDisplaySettings = async () => {
        try {
            const res = await getAccountSettings()
            if (res.status === 0 && res.data) {
                setSessionListDisplaySettings(res.data)
            }
        } catch (e) {
            console.error(e)
        }
    }

    return {
        isRemindVoiceOpen,
        sessionListDisplaySettings,
        setIsRemindVoiceOpen,
        setSessionListDisplaySettings,
        fetchSessionListDisplaySettings
    }
}, {
    persist: {
        enabled: true,
    }
})

