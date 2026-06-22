import request from "@/utils/request.js";

// /u/fans/getSessionPage 分页获取粉丝会话列表
export function getFansSessionPage(data) {
    return request({
        url: '/u/fans/getSessionPage',
        method: 'post',
        data
    })
}

// /u/channelUsersCus/getDetailById 根据粉丝id获取好友详情
export function getFansDetailById(params) {
    return request({
        url: '/u/channelUsersCus/getDetailById',
        method: 'post',
        params
    })
}

// /u/channelUsersCus/updateFansById 更新粉丝信息
export function updateCronyById(params) {
    return request({
        url: '/u/channelUsersCus/updateFansById',
        method: 'post',
        params
    })
}

// /u/channelUsersCus/page 分页获取客户列表
export function getFansPage(data) {
    return request({
        url: '/u/channelUsersCus/page',
        method: 'post',
        data
    })
}

// /u/fans/getAllSessionPage 分页查询所有会话列表【会话分配】
export function getAllSessionPage(params) {
    return request({
        url: '/u/fans/getAllSessionPage',
        method: 'post',
        params
    })
}

// /u/fans/assignSession 分配会话
export function assignSession(data) {
    return request({
        url: '/u/fans/assignSession',
        method: 'post',
        data,
    })
}

// /u/fans/resetReadAllFans 清除所有粉丝未读消息
export function resetReadAllCrony(params) {
    return request({
        url: '/u/fans/resetReadAllFans',
        method: 'post',
        params
    })
}

// /u/channelUsersCus/duplicate 重复粉丝关联
export function duplicateFansRelation(params) {
    return request({
        url: '/u/channelUsersCus/duplicate',
        method: 'post',
        params,
    })
}

// /u/fans/batchUpdateFansInfo 批量更新粉丝基本信息
export function batchUpdateFansInfo(data) {
    return request({
        url: '/u/fans/batchUpdateFansInfo',
        method: 'post',
        data
    })
}

// /u/channelUsersCus/confirmSelection 确认选择粉丝
export function confirmSelection(data) {
    return request({
        url: '/u/channelUsersCus/confirmSelection',
        method: 'post',
        data
    })
}