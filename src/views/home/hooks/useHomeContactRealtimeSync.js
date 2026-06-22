import {onBeforeUnmount, onMounted, watch} from 'vue'
import emitter from '@/hooks/useEventBus.js'
import {msgTypeMap} from '@/utils/config.js'
import {
    CLOS_BATCH_OPERATION,
    FANS_UNREAD,
    NEW_SESSION,
    RECORD_MSG,
    REMOVE_SESSION,
    UPDATE_CONTACT_INFO,
    UPDATE_CONTACT_INFO_TYPES,
    UPDATE_REPEAT_FANS_TAG,
    UPDATE_SESSION_LAST_MSG,
} from '@/utils/EventConfig.js'

/**
 * @description 处理联系人列表的实时更新，包括消息更新、会话增删、以及联系人的置顶/收藏/免打扰等状态更新
 * @param sessionStore
 * @param cronySessionList
 * @param getCronyList
 * @param sortByTopAndTime
 * @param formatLastTime
 * @param updateLocalTopState
 * @param updateLocalCollectState
 * @param updateLocalQuietState
 * @param updateLocalInvalidState
 * @param updateLocalContactProfileState
 * @param playRemindVoice
 * @param markContactScrollForRestore
 * @param handleCloseBatchOperation
 */
export function useHomeContactRealtimeSync({
                                               sessionStore,
                                               cronySessionList,
                                               getCronyList,
                                               sortByTopAndTime,
                                               formatLastTime,
                                               updateLocalTopState,
                                               updateLocalCollectState,
                                               updateLocalQuietState,
                                               updateLocalInvalidState,
                                               updateLocalContactProfileState,
                                               playRemindVoice,
                                               markContactScrollForRestore,
                                               handleCloseBatchOperation,
                                           }) {
    const findSessionIndexByChannelUser = (channelId, channelUserId) => {
        return cronySessionList.value.findIndex(item => item.channelId === channelId && item.channelUserId === channelUserId)
    }

    const findSessionIndexById = (id) => {
        return cronySessionList.value.findIndex(item => item.id === id)
    }

    const findSessionIndexByFans = (fansId, channelId) => {
        return cronySessionList.value.findIndex(item => item.id === fansId && item.channelId === channelId)
    }

    const resortSessionList = () => {
        cronySessionList.value = sortByTopAndTime(cronySessionList.value)
    }

    const isCurrentDetailSessionItem = (item) => {
        return item?.channelId === sessionStore.detailInfo?.channelId && item?.channelUserId === sessionStore.detailInfo?.channelUserId
    }

    const shouldPlayReminder = (item, messageDirection, extraCondition = true) => {
        return messageDirection === 1 && extraCondition && !isCurrentDetailSessionItem(item)
    }

    const buildNewSession = (data) => {
        const newSession = {
            ...data,
            settop: 0,
            setcollect: 0,
            setquiet: 0,
            setinvalid: 0,
        }
        delete newSession.cmd
        formatLastTime(newSession, newSession, 'lastChatTime')
        return newSession
    }

    const updateSessionPreview = (
        data,
        resolveIndex,
        timeField = 'createTime',
        resolveLastChatMsg = payload => msgTypeMap[payload.msgType] || payload.content,
        patchItem = null,
    ) => {
        if (!data) return null

        const idx = resolveIndex()
        if (idx === -1) return null

        const item = cronySessionList.value[idx]

        if (patchItem) {
            patchItem(item)
        }

        item.lastChatMsg = resolveLastChatMsg(data)
        formatLastTime(data, item, timeField)
        resortSessionList()

        return item
    }

    // 创建一个通用的联系人信息更新处理器
    const createStateUpdateContactInfoHandler = (updateState) => {
        return (payload) => {
            markContactScrollForRestore()
            updateState(payload.fansIds, payload.value)
        }
    }

    const updateContactInfoHandlers = {
        [UPDATE_CONTACT_INFO_TYPES.SET_TOP]: createStateUpdateContactInfoHandler(updateLocalTopState),
        [UPDATE_CONTACT_INFO_TYPES.SET_COLLECT]: createStateUpdateContactInfoHandler(updateLocalCollectState),
        [UPDATE_CONTACT_INFO_TYPES.SET_QUIET]: createStateUpdateContactInfoHandler(updateLocalQuietState),
        [UPDATE_CONTACT_INFO_TYPES.SET_INVALID]: createStateUpdateContactInfoHandler(updateLocalInvalidState),
        [UPDATE_CONTACT_INFO_TYPES.REFRESH]: () => {
            getCronyList(false, {keepList: true})
        },
        [UPDATE_CONTACT_INFO_TYPES.PROFILE]: (payload) => {
            updateLocalContactProfileState(payload.fansIds, payload)
        },
    }

    const handleUpdateContactInfo = (payload) => {
        const handler = payload?.type ? updateContactInfoHandlers[payload.type] : null
        handler?.(payload)
    }

    const handleUpdateRepeatFansTag = (data) => {
        const detailId = sessionStore.detailInfo?.id
        if (!detailId) return

        const idx = findSessionIndexById(detailId)
        if (idx === -1) return

        const nextValue = data > 0 ? 1 : 0
        cronySessionList.value[idx].duplicateFanStatus = nextValue
        sessionStore.detailInfo.duplicateFanStatus = nextValue
    }

    const handleFansUnread = (data) => {
        const item = updateSessionPreview(
            data,
            () => findSessionIndexByFans(data.fansId, data.channelId),
            'lastChatTime',
            payload => payload.lastChatMsg,
            (session) => {
                session.unreadQty = data.unreadQty
                if (data.messageDirection === 1 || data.unreadQty > 0) {
                    session.sinceLastActive = 0
                }
            },
        )
        if (!item) return

        if (shouldPlayReminder(item, data.messageDirection, data.unreadQty > 0)) {
            playRemindVoice()
        }

        if (data.unreadQty > 0) {
            sessionStore.getAllGroupList()
        }
    }

    const applySessionLastMessagePreview = (data, timeField = 'createTime') => {
        return updateSessionPreview(
            data,
            () => findSessionIndexByChannelUser(data.channelId, data.channelUserId),
            timeField,
        )
    }

    const handleRecordMsg = (data) => {
        const item = applySessionLastMessagePreview(data, 'createTime')
        if (!item) return

        if (shouldPlayReminder(item, data.messageDirection)) {
            playRemindVoice()
        }
    }

    const handleSessionLastMessageUpdate = (data) => {
        applySessionLastMessagePreview(data, 'createTime')
    }

    const handleRemoveSession = (data) => {
        if (!data) return
        markContactScrollForRestore()
        const list = cronySessionList.value
        const idx = findSessionIndexById(data.id)
        if (idx !== -1) {
            list.splice(idx, 1)
        }

        if (sessionStore.detailInfo?.id === data.id) {
            sessionStore.setDetailInfo(null)
        }

        sessionStore.getAllGroupList()
        getCronyList(false, {keepList: true})
    }

    const handleNewSession = (data) => {
        if (!data) return
        const newSession = buildNewSession(data)
        cronySessionList.value = sortByTopAndTime([
            ...cronySessionList.value,
            newSession,
        ])

        if (shouldPlayReminder(newSession, newSession.messageDirection, true)) {
            playRemindVoice()
        }

        sessionStore.getAllGroupList()
        getCronyList()
    }

    watch(() => sessionStore?.selectedGroupId, () => {
        getCronyList()
        sessionStore.setDetailInfo(null)
    })

    watch(() => sessionStore.detailInfo?.remarkName, (newVal) => {
        if (!sessionStore.detailInfo || !newVal) return

        const idx = findSessionIndexByChannelUser(sessionStore.detailInfo?.channelId, sessionStore.detailInfo?.channelUserId)
        if (idx === -1) return
        cronySessionList.value[idx].remarkName = newVal
    })

    onMounted(() => {
        emitter.on(CLOS_BATCH_OPERATION, handleCloseBatchOperation)
        emitter.on(UPDATE_CONTACT_INFO, handleUpdateContactInfo)
        emitter.on(UPDATE_REPEAT_FANS_TAG, handleUpdateRepeatFansTag)
        emitter.on(FANS_UNREAD, handleFansUnread)
        emitter.on(RECORD_MSG, handleRecordMsg)
        emitter.on(UPDATE_SESSION_LAST_MSG, handleSessionLastMessageUpdate)
        emitter.on(REMOVE_SESSION, handleRemoveSession)
        emitter.on(NEW_SESSION, handleNewSession)
    })

    onBeforeUnmount(() => {
        emitter.off(CLOS_BATCH_OPERATION, handleCloseBatchOperation)
        emitter.off(UPDATE_CONTACT_INFO, handleUpdateContactInfo)
        emitter.off(UPDATE_REPEAT_FANS_TAG, handleUpdateRepeatFansTag)
        emitter.off(FANS_UNREAD, handleFansUnread)
        emitter.off(RECORD_MSG, handleRecordMsg)
        emitter.off(UPDATE_SESSION_LAST_MSG, handleSessionLastMessageUpdate)
        emitter.off(REMOVE_SESSION, handleRemoveSession)
        emitter.off(NEW_SESSION, handleNewSession)
    })
}

