import request from "@/utils/request.js";
import qs from "qs";

// /u/cronyGroup/getAll 获取所有分组列表
export function getCronyGroupList(params) {
    return request({
        url: "/u/cronyGroup/getAll",
        method: "post",
        params,
    });
}

// /u/cronyGroup/addOrUpdate 添加或更新分组
export function addOrUpdateCronyGroup(params) {
    return request({
        url: "/u/cronyGroup/addOrUpdate",
        method: "post",
        params,
    });
}

// /u/cronyGroup/updateIsDisplay 更新分组是否显示
export function updateIsDisplayCronyGroup(params) {
    return request({
        url: "/u/cronyGroup/updateIsDisplay",
        method: "post",
        params,
    });
}

// /u/cronyGroup/delete 删除分组
export function deleteCronyGroup(params) {
    return request({
        url: "/u/cronyGroup/delete",
        method: "post",
        params,
    });
}

// /u/cronyGroup/updateSort 更新分组排序
export function updateSortCronyGroup(params) {
    return request({
        url: "/u/cronyGroup/updateSort",
        method: "post",
        params,
    });
}

// /u/cronyGroup/batSetting 批量设置自定义分组
export function batSettingCronyGroup(data) {
    return request({
        url: "/u/cronyGroup/batSetting",
        method: "post",
        data
    });
}

// /u/cronyGroup/batDeleteRelByCronyId 批量删除分组关联关系
export function batDeleteRelByCronyIdCronyGroup(params) {
    return request({
        url: "/u/cronyGroup/batDeleteRelByCronyId",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/cronyGroup/batDeleteRel 批量删除分组关联关系
export function batDeleteRelCronyGroup(params) {
    return request({
        url: "/u/cronyGroup/batDeleteRel",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/cronyGroup/settop 设置置顶
export function setTop(params) {
    return request({
        url: "/u/cronyGroup/settop",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/cronyGroup/setcollect 设置收藏
export function setCollect(params) {
    return request({
        url: "/u/cronyGroup/setcollect",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/cronyGroup/setquiet 设置免打扰
export function setQuiet(params) {
    return request({
        url: "/u/cronyGroup/setquiet",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/cronyGroup/setinvalid 设置无效会话
export function setInvalid(params) {
    return request({
        url: "/u/cronyGroup/setinvalid",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/fansMsg/setReadUnRead 设置消息已读未读
export function setReadUnRead(params) {
    return request({
        url: "/u/fansMsg/setReadUnRead",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    })
}
