import {defineStore} from 'pinia'
import {sendTextMsg} from "@/api/fansMsg.js";
import {getCronyGroupList} from "@/api/cronyGroup.js";
import {msgTypeMap} from "@/utils/config.js";
import {debounce} from "@/utils/tools.js";
import {SESSION_PERSIST_KEY} from "@/store/modules/persistKeys.js";
import {ElMessage} from "element-plus";

export const useSessionStore = defineStore('sessionStore', () => {
    const maxForwardSelectedMessages = 20 // 逐条转发最多选择消息数
    const referenceMsg = ref(null) // 引用内容
    const detailInfo = ref(null) // 当前聊天对象的信息
    const activeSessionKey = ref(null) // 当前会话唯一标识
    const activeSessionVersion = ref(0) // 当前会话切换版本
    const customerInfo = ref(null) // 当前客户资料
    const customerInfoSessionKey = ref(null) // 当前客户资料所属会话key
    const selectedCustomerServiceIds = ref([]) // 已确认选择的客服id
    const selectedGroupId = ref(null) // 当前选择的好友分组
    const groupId = ref(null) // 当前聊天对象的群组id
    const allGroupList = ref([])
    const referenceMsgList = ref([])
    const isSend = ref(false) // 是否发送消息
    const isSaveChatLibrary = ref(false) // 是否保存聊天记录到聊天库
    const referenceMsgShow = ref(false) // 引用内容显示
    const autoTranslateEnabled = ref(false) // 当前会话是否开启自动翻译
    const multiMessageSelectMode = ref(false) // 消息多选模式
    const forwardSelectedMessages = ref([]) // 逐条转发已选消息
    const forwardSelectedMessageIds = computed(() => forwardSelectedMessages.value.map(item => item.id))

    const buildSessionKey = (info) => {
        if (!info) return null

        return [
            info.id ?? '',
            info.channelId ?? '',
            info.channelUserId ?? '',
            info.fansType ?? ''
        ].join('__')
    }

    const createSessionSnapshot = (info = detailInfo.value) => {
        return {
            key: buildSessionKey(info),
            version: activeSessionVersion.value
        }
    }

    const getSessionKey = (info = detailInfo.value) => {
        return buildSessionKey(info)
    }

    const isSessionSnapshotCurrent = (snapshot, info = detailInfo.value) => {
        if (!snapshot?.key) return false

        return snapshot.key === buildSessionKey(info) && snapshot.version === activeSessionVersion.value
    }

    // 设置详情信息
    const setDetailInfo = (info) => {
        const nextSessionKey = buildSessionKey(info)
        const prevSessionKey = activeSessionKey.value

        detailInfo.value = info

        if (nextSessionKey !== prevSessionKey) {
            activeSessionVersion.value += 1
            customerInfo.value = null
            customerInfoSessionKey.value = null
            autoTranslateEnabled.value = false
            exitMessageMultiSelect()
        }

        activeSessionKey.value = nextSessionKey
    }

    const isForwardMessageSelectable = (msg) => {
        const isTemplateMessage = msg?.msgType === 'template' || msg?.otherContent?.[0]?.type === 'template' || msg?.otherContent?.type === 'template'

        return !!msg?.id && !isTemplateMessage && msg.otherContent?.revoke !== 1 && !msg.loading
    }

    const enterMessageMultiSelect = (msg = null) => {
        if (!multiMessageSelectMode.value) {
            forwardSelectedMessages.value = []
        }

        multiMessageSelectMode.value = true

        if (isForwardMessageSelectable(msg)) {
            toggleForwardSelectedMessage(msg, true)
        }
    }

    const exitMessageMultiSelect = () => {
        multiMessageSelectMode.value = false
        forwardSelectedMessages.value = []
    }

    const toggleForwardSelectedMessage = (msg, checked) => {
        if (!isForwardMessageSelectable(msg)) return

        const index = forwardSelectedMessages.value.findIndex(item => item.id === msg.id)
        if (checked && index === -1) {
            if (forwardSelectedMessages.value.length >= maxForwardSelectedMessages) {
                ElMessage.error(`最多只能选择 ${maxForwardSelectedMessages} 条消息`)
                return
            }
            forwardSelectedMessages.value = [...forwardSelectedMessages.value, msg]
            if (forwardSelectedMessages.value.length === maxForwardSelectedMessages) {
                ElMessage.error(`最多只能选择 ${maxForwardSelectedMessages} 条消息`)
            }
        } else if (!checked && index !== -1) {
            forwardSelectedMessages.value = forwardSelectedMessages.value.filter(item => item.id !== msg.id)
        }
    }

    const setAutoTranslateEnabled = (enabled) => {
        autoTranslateEnabled.value = !!enabled
    }

    const resetAutoTranslate = () => {
        autoTranslateEnabled.value = false
    }

    // 设置客户资料
    const setCustomerInfo = (info, sessionInfo = detailInfo.value) => {
        customerInfo.value = info
        customerInfoSessionKey.value = info ? buildSessionKey(sessionInfo) : null
    }

    // 设置已确认选择的客服id
    const setSelectedCustomerServiceIds = (ids = []) => {
        selectedCustomerServiceIds.value = Array.isArray(ids) ? [...ids] : []
    }

    //发送文本消息
    const sendMsg = async (content, tagType = null) => {
        return sendTextMsg({
            channelUserId: detailInfo.value.channelUserId,
            channelId: detailInfo.value.channelId,
            referMid: referenceMsg.value?.mid,
            content: encodeURIComponent(content),
            tagType: tagType
        })
    }

    // 设置当前聊天对象的群组id，settop=1 置顶 setcollect=1 收藏 setquiet=1 免打扰 setinvalid=1 无效会话
    const setGroupId = (id) => {
        selectedGroupId.value = id
        groupId.value = (id === 1 || id === 2 || id === 3 || id === 4) ? null : id
    }

    // 获取好友分组
    const getAllGroupList = debounce(async () => {
        try {
            const res = await getCronyGroupList()
            if (res.status === 0) {
                allGroupList.value = res.data
                allGroupList.value.all.id = null
            }
        } catch (e) {
            allGroupList.value = []
            console.log(e)
        }
    }, 300)

    // 引用消息
    const setReferenceMsg = (msg) => {
        msg.contentThumbText = msgTypeMap[msg.msgType] || msg.content;
        referenceMsgShow.value = true
        referenceMsg.value = msg

        const list = referenceMsgList.value
        if (list.some(item => (item.channelId === msg.channelId && item.channelUserId === msg.channelUserId))) {
            const idx = list.findIndex(item => (item.channelId === msg.channelId && item.channelUserId === msg.channelUserId))
            list[idx] = msg
        } else {
            list.push(msg)
        }
    }

    // 清空会话存储
    const $reset = () => {
        groupId.value = null
        selectedCustomerServiceIds.value = []
        selectedGroupId.value = null
        detailInfo.value = null
        activeSessionKey.value = null
        activeSessionVersion.value = 0
        customerInfo.value = null
        customerInfoSessionKey.value = null
        referenceMsg.value = null
        isSend.value = false
        referenceMsgShow.value = false
        isSaveChatLibrary.value = false
        autoTranslateEnabled.value = false
        multiMessageSelectMode.value = false
        forwardSelectedMessages.value = []
        allGroupList.value = []
        referenceMsgList.value = []
    }


    return {
        isSend,
        groupId,
        selectedCustomerServiceIds,
        selectedGroupId,
        detailInfo,
        customerInfo,
        customerInfoSessionKey,
        allGroupList,
        referenceMsg,
        referenceMsgShow,
        isSaveChatLibrary,
        autoTranslateEnabled,
        multiMessageSelectMode,
        maxForwardSelectedMessages,
        forwardSelectedMessages,
        forwardSelectedMessageIds,
        referenceMsgList,
        sendMsg,
        setGroupId,
        setDetailInfo,
        setAutoTranslateEnabled,
        resetAutoTranslate,
        createSessionSnapshot,
        getSessionKey,
        isSessionSnapshotCurrent,
        getAllGroupList,
        setReferenceMsg,
        enterMessageMultiSelect,
        exitMessageMultiSelect,
        toggleForwardSelectedMessage,
        isForwardMessageSelectable,
        setCustomerInfo,
        setSelectedCustomerServiceIds,
        $reset
    }
}, {
    persist: {
        enabled: true,
        strategies: [
            {
                key: SESSION_PERSIST_KEY,
                storage: window.sessionStorage,
                paths: [
                    'groupId',
                    'selectedCustomerServiceIds',
                    'selectedGroupId',
                    'detailInfo',
                    'referenceMsg',
                    'referenceMsgShow',
                    'referenceMsgList'
                ]
            }
        ]
    }
})
