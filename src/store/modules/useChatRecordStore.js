import {defineStore} from "pinia";

export const useChatRecordStore = defineStore('chatRecordStore', () => {

    const customerAccountId = ref(null)
    const lineAccountId = ref(null)
    const conversationId = ref(null)
    const conversationInfo = ref(null)
    const channelId = ref(null)
    const channelUserId = ref(null)

    const clearConversationState = () => {
        conversationId.value = null
        conversationInfo.value = null
    }

    const setCustomerAccount = (account) => {
        if (lineAccountId.value) lineAccountId.value = null; // 清除lineAccountId
        if (channelId.value) channelId.value = null; // 清除channelId
        if (channelUserId.value) channelUserId.value = null; // 清除channelUserId
        const nextCustomerAccountId = account?.id ?? null

        if (customerAccountId.value !== nextCustomerAccountId) {
            clearConversationState()
        }

        customerAccountId.value = nextCustomerAccountId
    }

    const setLineAccount = (account) => {
        if (customerAccountId.value) customerAccountId.value = null; // 清除customerAccountId
        const nextLineAccountId = account?.id ?? null
        const nextChannelId = account?.fbPageId ?? null
        const nextChannelUserId = account?.fbUserId ?? null

        if (
            lineAccountId.value !== nextLineAccountId
            || channelId.value !== nextChannelId
            || channelUserId.value !== nextChannelUserId
        ) {
            clearConversationState()
        }

        lineAccountId.value = nextLineAccountId
        channelId.value = nextChannelId
        channelUserId.value = nextChannelUserId
    }

    const setConversation = (conversation) => {
        conversationInfo.value = conversation
        conversationId.value = conversation?.id
    }

    const $reset = () => {
        customerAccountId.value = null
        lineAccountId.value = null
        conversationId.value = null
        conversationInfo.value = null
        channelId.value = null
        channelUserId.value = null
    }

    return {
        customerAccountId,
        lineAccountId,
        conversationId,
        conversationInfo,
        channelId,
        channelUserId,
        clearConversationState,
        setCustomerAccount,
        setLineAccount,
        setConversation,
        $reset
    }

}, {
    persist: {
        enabled: false,
    }
})
