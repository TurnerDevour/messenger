import request from "@/utils/request.js";
import qs from "qs";

// /u/facebookPage/getPage 获取facebook公共主页数据
export function getFacebookPage(params) {
    return request({
        url: "/u/facebookPage/getPage",
        method: "post",
        params,
    });
}

// /u/facebookUser/getPage 获取facebook用户主页数据
export function getFacebookUserPage(params) {
    return request({
        url: "/u/facebookUser/getPage",
        method: "post",
        params,
    });
}

// /u/facebookPage/messengerSwitch 开启或关闭Facebook Messenger
export function messengerSwitch(params) {
    return request({
        url: "/u/facebookPage/messengerSwitch",
        method: "post",
        params,
    });
}

// /u/facebookPage/setRemarkName 设置备注名
export function setRemarkName(params) {
    return request({
        url: "/u/facebookPage/setRemarkName",
        method: "post",
        params,
    });
}

// /u/facebookPage/syncFans 同步粉丝数据
export function syncFans(params) {
    return request({
        url: "/u/facebookPage/syncFans",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/facebookPage/batchDelete 删除主页
export function batchDelete(params) {
    return request({
        url: "/u/facebookPage/batchDelete",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/channelFansSyncLog/page 同步记录
export function channelFansSyncLog(params) {
    return request({
        url: "/u/channelFansSyncLog/page",
        method: "post",
        params,
    })
}
