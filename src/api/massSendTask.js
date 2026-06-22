import request from "@/utils/request.js";
import qs from "qs";

// /u/massSendTask/page - 获取群发任务分页列表
export function getMassSendTaskPage(data) {
    return request({
        url: "/u/massSendTask/page",
        method: "post",
        data
    });
}

// /u/massSendTask/create - 创建群发任务
export function createMassSendTask(data) {
    return request({
        url: "/u/massSendTask/create",
        method: "post",
        data
    });
}

// /u/massSendTask/update - 更新群发任务
export function updateMassSendTask(data) {
    return request({
        url: "/u/massSendTask/update",
        method: "post",
        data
    });
}

// /u/massSendTask/delete - 删除群发任务
export function deleteMassSendTask(params) {
    return request({
        url: "/u/massSendTask/delete",
        method: "post",
        params
    });
}

// /u/massSendTask/cancel - 取消群发任务
export function cancelMassSendTask(params) {
    return request({
        url: "/u/massSendTask/cancel",
        method: "post",
        params
    });
}

// /u/massSendTask/detail - 获取群发任务详情
export function getMassSendTaskDetail(params) {
    return request({
        url: "/u/massSendTask/detail",
        method: "get",
        params
    });
}

// /u/massSendTask/statistics - 获取群发任务统计数据
export function getMassSendTaskStatistics(params) {
    return request({
        url: "/u/massSendTask/statistics",
        method: "get",
        params
    });
}

// /u/massSendTask/recipient/page - 获取群发任务接收人分页列表
export function getMassSendTaskRecipientPage(data) {
    return request({
        url: "/u/massSendTask/recipient/page",
        method: "post",
        data
    });
}