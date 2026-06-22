import {defineStore} from "pinia";

export const useMonitorWordStore = defineStore('monitorWordStore', () => {
    const pendingTotal = ref(0)
    const processedTotal = ref(0)

    const $reset = () => {
        pendingTotal.value = 0
        processedTotal.value = 0
    }

    return {
        pendingTotal,
        processedTotal,
        $reset
    }
}, {
    persist: {
        enabled: false,
        strategies: []
    }
})
