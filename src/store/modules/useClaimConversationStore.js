import {defineStore} from "pinia";

export const useClaimConversationStore = defineStore('claimConversationStore', () => {
    const claimConversationData = ref(null)
    const drawer = ref(null)
    const fansType = ref(1)
    const cronyInfo = ref(null)
    const autoTranslateEnabled = ref(false)
    const activeSessionKey = ref(null)
    const activeSessionVersion = ref(0)

    const buildSessionKey = () => {
        if (!drawer.value || !claimConversationData.value) return null

        return [
            claimConversationData.value?.channelId ?? '',
            claimConversationData.value?.channelUserId ?? '',
            fansType.value ?? '',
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
            version: activeSessionVersion.value,
        }
    }

    const isSessionSnapshotCurrent = (snapshot) => {
        if (!snapshot?.key) return false

        return snapshot.key === activeSessionKey.value && snapshot.version === activeSessionVersion.value
    }

    const setClaimConversationData = (data) => {
        claimConversationData.value = data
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

    const setAutoTranslateEnabled = (enabled) => {
        autoTranslateEnabled.value = !!enabled
    }

    const resetAutoTranslate = () => {
        autoTranslateEnabled.value = false
    }

    const $reset = () => {
        claimConversationData.value = null
        drawer.value = null
        fansType.value = 1
        cronyInfo.value = null
        autoTranslateEnabled.value = false
        activeSessionKey.value = null
        activeSessionVersion.value = 0
    }

    return {
        drawer,
        fansType,
        cronyInfo,
        claimConversationData,
        autoTranslateEnabled,
        createSessionSnapshot,
        isSessionSnapshotCurrent,
        setDrawerData,
        setFansType,
        setCronyInfo,
        setClaimConversationData,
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
