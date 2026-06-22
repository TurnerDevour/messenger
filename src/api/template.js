import request from "@/utils/request.js";

// /u/template/platform/page 分页查询平台模板
export function getSiteMessages(data) {
    return request({
        url: '/u/template/platform/page',
        method: 'post',
        data
    })
}

// /u/template/recommend-phrase/page 分页查询推荐短语
export function getRecommendPhrase(data) {
    return request({
        url: '/u/template/recommend-phrase/page',
        method: 'post',
        data
    })
}

// /u/template/platform/add 新增平台模板
export function addPlatformTemplate(data) {
    return request({
        url: '/u/template/platform/add',
        method: 'post',
        data
    })
}

// /u/template/platform/detail 获取平台模板详情
export function getPlatformTemplateDetail(id) {
    return request({
        url: `/u/template/platform/detail/${id}`,
        method: 'get',
    })
}

// /u/template/platform/delete 删除模板
export function deletePlatformTemplate(data) {
    return request({
        url: `/u/template/platform/delete`,
        method: 'post',
        data
    })
}

// /u/template/platform/sync 同步平台模板
export function syncPlatformTemplate(data) {
    return request({
        url: `/u/template/platform/sync`,
        method: 'post',
        data
    })
}
