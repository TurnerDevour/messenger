import request from "@/utils/request.js";

// /u/oauth/getAuthUrl 获取授权链接
export function getAuthUrl(params) {
    return request({
        url: "/u/oauth/getAuthUrl",
        method: "post",
        params,
    });
}

// /u/oauth/uploadAuthCode 上传授权码
export function uploadAuthCode(params) {
    return request({
        url: "/u/oauth/uploadAuthCode",
        method: "post",
        params,
        skipAuth: true
    });
}
