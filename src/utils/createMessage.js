import dayjs from "dayjs";

/**
 * 创建消息对象
 * @param {Object} params
 * @param {Object} params.tenantAccountStore - 租户账号Store
 * @param {Object} params.sessionStore - 会话Store
 * @param {String|null} params.content - 消息内容
 * @param {String} params.msgType - 消息类型 text/attachment/refermsg
 * @param {Array|null} params.otherContent - 其他内容
 * @returns {Object} 消息对象
 */
export const createMessageContent = ({tenantAccountStore, sessionStore, content = null, msgType = 'text', otherContent = null}) => {
    return {
        id: null,
        tempId: `temp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        creator: `${tenantAccountStore.userInfo?.id}`,
        creatorName: `${tenantAccountStore.userInfo?.employeeName}`,
        accountAvatar: `${tenantAccountStore.userInfo?.accountAvatar}`,
        content: content,
        msgType: msgType,
        isRead: false,
        messageDirection: 2,
        lastTranslation: null,
        createTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        channelUserId: sessionStore.detailInfo?.channelUserId || sessionStore.userInfo?.channelUserId,
        channelId: sessionStore.detailInfo?.channelId || sessionStore.userInfo?.channelId,
        otherContent: otherContent,
        loading: true,
        sendError: null
    };
};
