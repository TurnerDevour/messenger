import {defineStore} from "pinia";

export const useMassStore = defineStore('massStore', () => {
    const massAdd = ref('')

    const $reset = () => {
        massAdd.value = ''
    }

    return {
        massAdd,
        $reset
    }
}, {
    persist: {
        enabled: true,
        strategies: [
            {
                storage: window.sessionStorage,
                paths: ['massAdd']
            }
        ]
    }
})
