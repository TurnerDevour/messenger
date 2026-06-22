import request from "@/utils/request.js";
import qs from "qs";

// /u/fansMsg/getPage 分页查询聊天消息记录
export function getMsgPage(data) {
    return request({
        url: "/u/fansMsg/getPage",
        method: "post",
        data,
    });
}

// /u/fansMsg/sendTextMsg 发送文本消息
export function sendTextMsg(params) {
    return request({
        url: "/u/fansMsg/sendTextMsg",
        method: "post",
        params,
    });
}

// /u/fansMsg/sendImageMsg 发送图片消息
export function sendImageMsg(params, data) {
    return request({
        url: "/u/fansMsg/sendImageMsg",
        method: "post",
        params,
        data,
        headers: {
            'Content-Type': 'multipart/form-data'
        },
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat', skipNulls: true})
        }
    });
}

// /u/fansMsg/sendVideoMsg 发送视频消息
export function sendVideoMsg(params, data) {
    return request({
        url: "/u/fansMsg/sendVideoMsg",
        method: "post",
        params,
        data,
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
}

// /u/fansMsg/sendFileMsg 发送文件消息
export function sendFileMsg(params, data) {
    return request({
        url: "/u/fansMsg/sendFileMsg",
        method: "post",
        params,
        data,
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
}

// /u/fansMsg/sendMsgByMaterialId 通过materialId发送信息
export function sendMsgByMaterialId(params) {
    return request({
        url: "/u/fansMsg/sendMsgByMaterialId",
        method: "post",
        params
    });
}

// /u/fansMsg/revokeMessage 撤回消息
export function revokeMessage(params) {
    return request({
        url: "/u/fansMsg/revokeMessage",
        method: "post",
        params
    });
}

// /u/search/messages 获取历史消息记录
export function getHistoryPage(data) {
    return request({
        url: "/u/search/messages",
        method: "post",
        data,
    });
}

// /u/fansMsg/sendTemplateMsg 发送模板消息
export function sendTemplateMsg(params) {
    return request({
        url: "/u/fansMsg/sendTemplateMsg",
        method: "post",
        params,
    })
}

// /u/translate/translateText 翻译文本
export function translateText(params) {
    return request({
        url: "/u/translate/translateText",
        method: "post",
        params,
    })
}

// /u/fansMsg/forwardMsg 逐条转发消息
export function forwardMsg(data) {
    return request({
        url: "/u/fansMsg/forwardMsg",
        method: "post",
        data,
    })
}