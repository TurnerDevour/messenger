import {defineStore} from 'pinia'
import {TICKET_PERSIST_KEY} from "@/store/modules/persistKeys.js";

export const useTicketStore = defineStore('ticketStore', () => {
    const ticketToken = ref('')
    const ticketInfo = ref('')

    const $reset = () => {
        ticketToken.value = ''
        ticketInfo.value = ''
    }

    return {
        ticketToken,
        ticketInfo,
        $reset
    }
}, {
    persist: {
        enabled: true,
        strategies: [
            {
                key: TICKET_PERSIST_KEY,
                storage: window.sessionStorage,
            }
        ]
    }
})
