import request from "@/utils/request.js";
import qs from "qs";

// /u/instagramUsers/getPage - 分页获取Instagram用户列表
export function getInstagramUserPage(data) {
    return request({
        url: "/u/instagramUsers/getPage",
        method: "post",
        data,
    });
}

// /u/instagramUsers/messengerSwitch - Instagram用户开关
export function instagramUserMessengerSwitch(params) {
    return request({
        url: "/u/instagramUsers/messengerSwitch",
        method: "post",
        params,
    });
}

// /u/instagramUsers/syncFans - 同步Instagram用户粉丝
export function syncInstagramUserFans(params) {
    return request({
        url: "/u/instagramUsers/syncFans",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/instagramUsers/batchDelete - 批量删除Instagram用户
export function batchDeleteInstagramUsers(params) {
    return request({
        url: "/u/instagramUsers/batchDelete",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/instagramUsers/setRemarkName - 设置Instagram用户备注名
export function setInstagramUserRemarkName(params) {
    return request({
        url: "/u/instagramUsers/setRemarkName",
        method: "post",
        params,
    });
}