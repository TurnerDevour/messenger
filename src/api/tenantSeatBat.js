import request from "@/utils/request.js";

// /u/tenantSeatsBat/getSeatsStat 获取坐席统计
export function getSeatsStat() {
    return request({
        url: "/u/tenantSeatsBat/getSeatsStat",
        method: "post"
    });
}

// /u/tenantSeatsBat/getSeatsPage 获取坐席分页
export function getSeatsPage(params) {
    return request({
        url: "/u/tenantSeatsBat/getSeatsPage",
        method: "post",
        params
    });
}

// /u/tenantServiceBat/getServicebatStat 获取端口统计
export function getServiceBatStat(params) {
    return request({
        url: "/u/tenantServiceBat/getServicebatStat",
        method: "post",
        params
    });
}

// /u/tenantServiceBat/getServicebatPage 获取端口分页
export function getServiceBatPage(params) {
    return request({
        url: "/u/tenantServiceBat/getServicebatPage",
        method: "post",
        params
    });
}