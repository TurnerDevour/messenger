import {translateCronyMsg} from "@/api/translate.js";
import emitter from "@/hooks/useEventBus.js";
import useScrollbarAdapter from "@/hooks/useScrollbarAdapter.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {RE_TRANSLATE} from "@/utils/EventConfig.js";

export default function useSessionAutoTranslate({
    chatContainer,
    msgList,
    isAutoTranslatableMessage,
    createSessionSnapshot,
    isSessionSnapshotCurrent,
    isAutoTranslateEnabled,
}) {
    const tenantAccountStore = useTenantAccountStore()
    const {getScrollElement} = useScrollbarAdapter(chatContainer)
    const translatingMsgIds = new Set()
    let autoTranslateSuppressedUntil = 0

    const suppressAutoTranslateTemporarily = (duration = 1200) => {
        autoTranslateSuppressedUntil = Date.now() + duration
    }

    const isAutoTranslateSuppressed = () => Date.now() < autoTranslateSuppressedUntil

    const getCurrentTargetLanguage = () => tenantAccountStore.userInfo?.nativeLanguage || null

    const getAllMessages = () => {
        return Object.keys(msgList.value)
            .sort()
            .flatMap(dateKey => msgList.value[dateKey]?.list || [])
    }

    const findMessageById = (msgId) => {
        return getAllMessages().find(item => String(item.id) === String(msgId)) || null
    }

    const applyMessageTranslation = (msgId, translation, targetLanguage) => {
        const targetMsg = findMessageById(msgId)
        if (!targetMsg) return

        targetMsg.translationLoading = false
        targetMsg.lastTranslation = translation
        if (targetLanguage) {
            targetMsg.autoTranslatedLanguage = targetLanguage
        }
    }

    const getVisibleMessageIds = () => {
        const containerElement = getScrollElement()
        if (!containerElement) return []

        const containerRect = containerElement.getBoundingClientRect()
        const messageNodes = containerElement.querySelectorAll('[data-chat-msg-id]')

        return Array.from(messageNodes)
            .filter(node => {
                const rect = node.getBoundingClientRect()
                return rect.bottom >= containerRect.top && rect.top <= containerRect.bottom
            })
            .map(node => node.dataset.chatMsgId)
            .filter(Boolean)
    }

    const translateMessageItem = async (item, {
        sessionSnapshot = createSessionSnapshot(),
        targetLanguage = getCurrentTargetLanguage(),
        force = false,
        requireAutoTranslateEnabled = false,
    } = {}) => {
        if (!item?.id || !isAutoTranslatableMessage(item)) return
        if (requireAutoTranslateEnabled && !targetLanguage) return
        if (!force && targetLanguage && item.lastTranslation && item.autoTranslatedLanguage === targetLanguage) return
        if (translatingMsgIds.has(item.id)) return
        if (requireAutoTranslateEnabled && !isAutoTranslateEnabled()) return

        translatingMsgIds.add(item.id)
        item.translationLoading = true

        try {
            const res = await translateCronyMsg({
                msgId: item.id
            })

            if (res.status !== 0) return
            if (!isSessionSnapshotCurrent(sessionSnapshot)) return
            if (requireAutoTranslateEnabled && !isAutoTranslateEnabled()) return
            if (targetLanguage && targetLanguage !== getCurrentTargetLanguage()) return

            applyMessageTranslation(item.id, res.data.translation, targetLanguage)

            if (res.data?.detectedLanguages?.[0]) {
                emitter.emit(RE_TRANSLATE, res.data.detectedLanguages[0])
            }
        } catch (e) {
            console.log(e)
        } finally {
            item.translationLoading = false
            translatingMsgIds.delete(item.id)
        }
    }

    const translateVisibleMessages = async (sessionSnapshot = createSessionSnapshot(), {ignoreSuppression = false} = {}) => {
        if (!isAutoTranslateEnabled()) return
        if (!ignoreSuppression && isAutoTranslateSuppressed()) return

        const targetLanguage = getCurrentTargetLanguage()
        if (!targetLanguage) return

        const visibleMessages = getVisibleMessageIds()
            .map(msgId => findMessageById(msgId))
            .filter(item => item && isAutoTranslatableMessage(item))
            .filter(item => item.autoTranslatedLanguage !== targetLanguage)

        if (!visibleMessages.length) return

        await Promise.allSettled(
            visibleMessages.map(item => translateMessageItem(item, {
                sessionSnapshot,
                targetLanguage,
                requireAutoTranslateEnabled: true,
            }))
        )
    }

    return {
        getCurrentTargetLanguage,
        suppressAutoTranslateTemporarily,
        isAutoTranslateSuppressed,
        translateMessageItem,
        translateVisibleMessages,
    }
}

