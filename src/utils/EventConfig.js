/**
 * 普通操作类型
 *
 * */
// 关闭联系人批量操作菜单
export const CLOS_BATCH_OPERATION = 'closeBatchOperation'
// 重新翻译
export const RE_TRANSLATE = 'reTranslate'
// 选择素材库
export const SELECTED_MATERIAL = 'selectedMaterial'
// 发送成功
export const SEND_SUCCESS = 'sendSuccess'
// 发送失败
export const SEND_FAIL = 'sendFail'
// 发送新消息
export const SEND_NEW_MSG = 'sendNewMsg'
// 修改联系人信息
export const UPDATE_CONTACT_INFO = 'updateContactInfo'
// 更新会话列表中的最后一条消息预览
export const UPDATE_SESSION_LAST_MSG = 'updateSessionLastMsg'
//更新联系人信息的类型
export const UPDATE_CONTACT_INFO_TYPES = {
    SET_TOP: 'settop',
    SET_COLLECT: 'setcollect',
    SET_QUIET: 'setquiet',
    SET_INVALID: 'setinvalid',
    PROFILE: 'profile',
    REFRESH: 'refresh'
}
// 更新领取会话列表
export const UPDATE_RECEIVE_SESSION_LIST = 'updateReceiveSessionList'
// 更新重粉标记
export const UPDATE_REPEAT_FANS_TAG = 'updateRepeatFansTag'


/**
 * 服务器消息命令
 *
 * */
// 登录成功消息
export const LOGIN_SUCCESS = 'loginSuccess'
// 粉丝未读消息
export const FANS_UNREAD = 'FansUnread'
// 当切换到当前好友的聊天界面时的增量消息
export const RECORD_MSG = 'recordMsg'
// 视频下载完成消息
export const MSG_DOWNLOAD_COMPLETE = 'MsgDownLoadComplete'
// 创建新会话消息
export const NEW_SESSION = 'NewSession'
// 粉丝阅读消息
export const FANS_READ = 'FansRead'
// 会话移除消息
export const REMOVE_SESSION = 'RemoveSession'
// 翻译消息完成消息
export const TRANSLATE = 'translate'
// 产品过期消息
export const ARREARS = 'arrears'
// 会话同步完成消息
export const CRONY_COMPLETED = 'CronyCompleted'
// 同步FB消息
export const SYNC_FB_MSG = 'syncFbMsg'
// 粉丝基本信息更新消息
export const CHANNEL_USERS_CUS_UPDATE = 'ChannelUsersCusUpdate'
// 粉丝同步完成消息
export const FANS_SYNC_COMPLETED = 'FansSyncCompleted'
