import request from "@/utils/request.js";
import qs from "qs";

// /u/facebookUser/getPage 获取facebook用户主页数据
export function getFacebookUserPage(params) {
    return request({
        url: "/u/facebookUser/getPage",
        method: "post",
        params,
    });
}

// /u/facebookUser/batchDelete 批量删除facebook用户
export function batchDeleteFacebookUser(params) {
    return request({
        url: "/u/facebookUser/batchDelete",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/facebookUser/syncPageList 同步facebook用户主页列表
export function syncFacebookUserPageList(params) {
    return request({
        url: "/u/facebookUser/syncPageList",
        method: "post",
        params,
    });
}
