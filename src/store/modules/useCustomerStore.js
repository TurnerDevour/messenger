import {defineStore} from "pinia";

export const useCustomerStore = defineStore('customerStore', () => {
    const customerData = ref(null)
    const drawer = ref(null)
    const fansType = ref(1)
    const tabActive = ref('chat')
    const cronyInfo = ref(null)
    const autoTranslateEnabled = ref(false)
    const activeSessionKey = ref(null)
    const activeSessionVersion = ref(0)

    const buildSessionKey = () => {
        if (!drawer.value || !customerData.value) return null

        return [
            customerData.value?.channelId ?? '',
            customerData.value?.channelUserId ?? '',
            fansType.value ?? '',
            tabActive.value ?? ''
        ].join('__')
    }

    const syncSessionState = () => {
        const nextSessionKey = buildSessionKey()

        if (nextSessionKey !== activeSessionKey.value) {
            activeSessionVersion.value += 1
            autoTranslateEnabled.value = false
        }

        activeSessionKey.value = nextSessionKey
    }

    const createSessionSnapshot = () => {
        return {
            key: activeSessionKey.value,
            version: activeSessionVersion.value
        }
    }

    const isSessionSnapshotCurrent = (snapshot) => {
        if (!snapshot?.key) return false

        return snapshot.key === activeSessionKey.value && snapshot.version === activeSessionVersion.value
    }

    const setCustomerData = (data) => {
        customerData.value = data
        syncSessionState()
    }

    const setDrawerData = (drawerData) => {
        drawer.value = drawerData
        syncSessionState()
    }

    const setCronyInfo = (data) => {
        cronyInfo.value = data
    }

    const setFansType = (type) => {
        fansType.value = type
        syncSessionState()
    }

    const setTabActive = (tab) => {
        tabActive.value = tab
        syncSessionState()
    }

    const setAutoTranslateEnabled = (enabled) => {
        autoTranslateEnabled.value = !!enabled
    }

    const resetAutoTranslate = () => {
        autoTranslateEnabled.value = false
    }

    const $reset = () => {
        customerData.value = null
        drawer.value = null
        fansType.value = 1
        tabActive.value = 'chat'
        cronyInfo.value = null
        autoTranslateEnabled.value = false
        activeSessionKey.value = null
        activeSessionVersion.value = 0
    }

    return {
        drawer,
        fansType,
        tabActive,
        cronyInfo,
        customerData,
        autoTranslateEnabled,
        createSessionSnapshot,
        isSessionSnapshotCurrent,
        setDrawerData,
        setFansType,
        setTabActive,
        setCronyInfo,
        setCustomerData,
        setAutoTranslateEnabled,
        resetAutoTranslate,
        $reset
    }
}, {
    persist: {
        enabled: false,
        strategies: []
    }
})
