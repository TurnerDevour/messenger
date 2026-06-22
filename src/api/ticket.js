import request from '@/utils/request'
import qs from "qs";

// /u/ticket/page 工单列表分页
export function getTicketPage(data) {
    return request({
        url: '/u/ticket/page',
        method: 'post',
        data
    })
}

// /u/ticket/create 创建工单
export function createTicket(data) {
    return request({
        url: '/u/ticket/create',
        method: 'post',
        data
    })
}

// /u/ticket/detail 工单详情
export function getTicketDetail(params) {
    return request({
        url: '/u/ticket/detail',
        method: 'get',
        params
    })
}

// /u/ticket/delete 删除工单
export function deleteTicket(data) {
    return request({
        url: '/u/ticket/delete',
        method: 'post',
        data
    })
}

// /u/ticket/shareLink 生成工单分享链接
export function generateTicketShareLink(params) {
    return request({
        url: '/u/ticket/shareLink',
        method: 'get',
        params
    })
}

// /o/ticket/access 工单访问授权
export function accessTicketAuth(data) {
    return request({
        url: '/o/ticket/access',
        method: 'post',
        data,
        skipAuth: true,
    })
}

// /o/ticket/csrList 客服列表
export function getCsrList(params) {
    return request({
        url: '/o/ticket/csrList',
        method: 'get',
        params,
        ticketTokenAuth: true,
    })
}

// /o/ticket/checkPassword 工单访问密码校验
export function checkTicketPassword(params) {
    return request({
        url: '/o/ticket/checkPassword',
        method: 'get',
        params,
        ticketTokenAuth: true,
    })
}

// /o/ticket/overview 工单统计概览
export function getTicketOverview(data) {
    return request({
        url: '/o/ticket/overview',
        method: 'post',
        data,
        ticketTokenAuth: true,
    })
}

// /o/ticket/trend 工单趋势分析
export function getTicketTrend(data) {
    return request({
        url: '/o/ticket/trend',
        method: 'post',
        data,
        ticketTokenAuth: true,
    })
}

// /o/ticket/channelAccountStats 工单渠道统计
export function getTicketChannelAccountStats(data) {
    return request({
        url: '/o/ticket/channelAccountStats',
        method: 'post',
        data,
        ticketTokenAuth: true,
    })
}

// /o/ticket/csrStats 工单客服进粉统计
export function getTicketCsrStats(data) {
    return request({
        url: '/o/ticket/csrStats',
        method: 'post',
        data,
        ticketTokenAuth: true,
    })
}

// /o/ticket/channelAccounts 工单渠道账号列表
export function getTicketChannelAccounts(params) {
    return request({
        url: '/o/ticket/channelAccounts',
        method: 'get',
        params,
        ticketTokenAuth: true,
    })
}

// /o/ticket/fanDetails 工单粉丝详情
export function getTicketFanDetails(data) {
    return request({
        url: '/o/ticket/fanDetails',
        method: 'post',
        data,
        ticketTokenAuth: true,
    })
}

// /o/ticket/export/fanDetail 工单粉丝详情导出
export function exportTicketFanDetails(data) {
    return request({
        url: '/o/ticket/export/fanDetail',
        method: 'post',
        data,
        ticketTokenAuth: true,
        responseType: 'blob',
    })
}

// /o/ticket/exportChannelAccountStats 工单渠道统计导出
export function exportTicketChannelAccountStats(data) {
    return request({
        url: '/o/ticket/exportChannelAccountStats',
        method: 'post',
        data,
        ticketTokenAuth: true,
        responseType: 'blob',
    })
}

// /o/ticket/exportCsrStats 工单客服进粉统计导出
export function exportTicketCsrStats(data) {
    return request({
        url: '/o/ticket/exportCsrStats',
        method: 'post',
        data,
        ticketTokenAuth: true,
        responseType: 'blob',
    })
}
