import request from "@/utils/request.js";
import qs from "qs";

// /u/tenantAccount/login  登录
export function tenantAccountLoginApi(params) {
    return request({
        url: "/u/tenantAccount/login",
        method: "POST",
        params
    });
}

// /u/tenantAccount/logout 退出登录
export function logoutApi() {
    return request({
        url: "/u/tenantAccount/logout",
        method: "post",
    });
}

// 获取当前账号信息 /u/tenantAccount/getCurrent
export function getAccountNameApi() {
    return request({
        url: "/u/tenantAccount/getCurrent",
        method: "POST"
    });
}

// /u/tenantAccount/getSubAccountPage 获取子账号列表信息
export function getSubAccountPageApi(data) {
    return request({
        url: "/u/tenantAccount/getSubAccountPage",
        method: "POST",
        data,
    });
}

// /u/tenantAccount/addOrUpdateSubAccount 添加或修改子账号
export function addOrUpdateSubAccountApi(data) {
    return request({
        url: "/u/tenantAccount/addOrUpdateSubAccount",
        method: "POST",
        data
    });
}

// /u/tenantAccount/deleteSubAccount 删除子账号
export function deleteSubAccount(params) {
    return request({
        url: "/u/tenantAccount/deleteSubAccount",
        method: "POST",
        params
    });
}

// /u/tenantAccount/updatePwd 修改密码
export function updatePwdApi(params) {
    return request({
        url: "/u/tenantAccount/updatePwd",
        method: "POST",
        params
    });
}

// /u/tenantAccount/resetPwd 重置密码
export function resetPwdApi(params) {
    return request({
        url: "/u/tenantAccount/resetPwd",
        method: "POST",
        params
    });
}

// /u/tenantAccount/getSubAccount 获取子账号信息
export function getSubAccountApi(params) {
    return request({
        url: "/u/tenantAccount/getSubAccount",
        method: "POST",
        params
    });
}

// /u/tenantAccount/updateFansNativeLanguage 修改母语
export function updateFansNativeLanguageApi(params) {
    return request({
        url: "/u/tenantAccount/updateFansNativeLanguage",
        method: "POST",
        params,
        paramsSerializer: params => {
            // 序列化请求参数，不许忽略空值 null，需要把空值 null传递给后端 strictNullHandling: false
            return qs.stringify(params);
        },
    })
}

// /u/tenantAccount/updateDefaultFansNativeLanguage 修改默认语言
export function updateDefaultFansLanguageApi(params) {
    return request({
        url: "/u/tenantAccount/updateDefaultFansNativeLanguage",
        method: "POST",
        params
    })
}

// /u/tenantAccountGroup/getAll 查询所有客服分组
export function getAllGroupApi() {
    return request({
        url: "/u/tenantAccountGroup/getAll",
        method: "POST",
    })
}

// /u/tenantAccountGroup/addOrUpdate 添加或修改客服分组
export function addOrUpdateGroupApi(params) {
    return request({
        url: "/u/tenantAccountGroup/addOrUpdate",
        method: "POST",
        params
    })
}

// /u/tenantAccountGroup/delete 删除分组
export function deleteGroupApi(params) {
    return request({
        url: "/u/tenantAccountGroup/delete",
        method: "POST",
        params
    })
}

// /u/tenantAccountGroup/batSetting 给客服设置分组
export function batSettingApi(data) {
    return request({
        url: "/u/tenantAccountGroup/batSetting",
        method: "POST",
        data
    })
}

// /u/tenantAccount/setProxyTenantAccount?accountIds=563,569 设置代聊客服
export function setProxyTenantAccount(params) {
    return request({
        url: "/u/tenantAccount/setProxyTenantAccount",
        method: "POST",
        params
    })
}

// /u/tenantAccountSettings/get 获取当前账号展示的偏好设置
export function getAccountSettings(params) {
    return request({
        url: "/u/tenantAccountSettings/get",
        method: "POST",
        params
    })
}

// /u/tenantAccountSettings/update 更新账号展示的偏好设置
export function updateAccountSettings(data) {
    return request({
        url: "/u/tenantAccountSettings/update",
        method: "POST",
        data
    })
}