import request from "@/utils/request.js";
import qs from "qs";

// /u/siteMessages/getSiteMessagesPage 分页获取站内信列表
export function getSiteMessagesPage(params) {
    return request({
        url: "/u/siteMessages/getSiteMessagesPage",
        method: "post",
        params,
    });
}

// /u/siteMessages/setRead 设置站内信已读
export function setRead(params) {
    return request({
        url: "/u/siteMessages/setRead",
        method: "post",
        params,
    });
}