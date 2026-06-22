import request from "@/utils/request.js";

// /u/welcomeRule/page - 欢迎语规则分页查询
export function getWelcomeRulePage(data) {
    return request({
        url: `/u/welcomeRule/page`,
        method: 'POST',
        data
    })
}

// /u/welcomeRule/bindChannels - 批量绑定/解绑渠道账号
export function bindChannels(data) {
    return request({
        url: `/u/welcomeRule/bindChannels`,
        method: 'POST',
        data
    })
}

// /u/welcomeRule/create 新增欢迎语规则
export function createWelcomeRule(data) {
    return request({
        url: `/u/welcomeRule/create`,
        method: 'POST',
        data
    })
}

// /u/welcomeRule/update 更新欢迎语规则
export function updateWelcomeRule(data) {
    return request({
        url: `/u/welcomeRule/update`,
        method: 'POST',
        data
    })
}

// /u/welcomeRule/delete 删除欢迎语规则
export function deleteWelcomeRule(params) {
    return request({
        url: `/u/welcomeRule/delete`,
        method: 'POST',
        params
    })
}

// /u/welcomeRule/updateStatus 更新欢迎语规则状态
export function updateStatus(data) {
    return request({
        url: `/u/welcomeRule/updateStatus`,
        method: 'POST',
        data
    })
}

// /u/welcomeRule/detail 获取欢迎语规则详情
export function welcomeRuleDetail(params) {
    return request({
        url: `/u/welcomeRule/detail`,
        method: 'GET',
        params
    })
}

// /u/welcomeRule/pageChannels 根据规则ID获取绑定的渠道信息
export function pageChannels(data) {
    return request({
        url: `/u/welcomeRule/pageChannels`,
        method: 'POST',
        data
    })
}