import request from "@/utils/request.js";

// /u/userstag/pagePublicTags 获取用户标签
export function pagePublicTags(params) {
    return request({
        url: '/u/userstag/pageTags',
        method: 'post',
        params
    });
}

// /u/userstag/add 新增用户标签
export function addUserTag(data) {
    return request({
        url: '/u/userstag/add',
        method: 'post',
        data
    });
}

// /u/userstag/update 修改用户标签
export function updateUserTag(data) {
    return request({
        url: '/u/userstag/update',
        method: 'post',
        data
    });
}

// /u/userstag/delete 删除用户标签
export function deleteUserTag(params) {
    return request({
        url: '/u/userstag/delete',
        method: 'post',
        params
    });
}

// /u/userstag/listUserTags 获取用户关联的标签数据
export function listUserTags(params) {
    return request({
        url: '/u/userstag/listUserTags',
        method: 'post',
        params
    });
}

// /u/userstag/listAllTags 获取所有标签数据
export function listAllTags(params) {
    return request({
        url: '/u/userstag/listAllTags',
        method: 'post',
        params
    });
}

// /u/userstag/overrideUserTags 覆盖用户标签
export function overrideUserTags(data) {
    return request({
        url: '/u/userstag/overrideUserTags',
        method: 'post',
        data
    });
}

// /u/userstag/batchAddUserTags 批量新增用户标签
export function batchAddUserTags(data) {
    return request({
        url: '/u/userstag/batchAddUserTags',
        method: 'post',
        data
    });
}

// /u/userstag/batchOverrideUserTags 批量覆盖用户标签
export function batchOverrideUserTags(data) {
    return request({
        url: '/u/userstag/batchOverrideUserTags',
        method: 'post',
        data
    });
}