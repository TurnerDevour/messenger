import request from "@/utils/request.js";
import qs from "qs";

// /u/cycleSendTask/page 分页查询循环群发任务
export function cycleSendTaskPage(data) {
    return request({
        url: "/u/cycleSendTask/page",
        method: "post",
        data
    });
}

// /u/cycleSendTask/precalculate 预计循环任务执行时间
export function cycleSendTaskSuccess(data) {
    return request({
        url: "/u/cycleSendTask/precalculate",
        method: "post",
        data
    })
}

// /u/cycleSendTask/create 创建循环群发任务
export function cycleSendTaskCreate(data) {
    return request({
        url: "/u/cycleSendTask/create",
        method: "post",
        data
    })
}

// /u/cycleSendTask/cancel 取消循环群发任务
export function cycleSendTaskCancel(params) {
    return request({
        url: "/u/cycleSendTask/cancel",
        method: "post",
        params
    })
}

// /u/cycleSendTask/detail 获取循环群发详情
export function cycleSendTaskDetail(params) {
    return request({
        url: "/u/cycleSendTask/detail",
        method: "get",
        params
    })
}

// /u/cycleSendTask/updateContent 更新循环群发任务话术
export function cycleSendTaskUpdateContent(data) {
    return request({
        url: "/u/cycleSendTask/updateContent",
        method: "post",
        data
    })
}

// /u/cycleSendTask/updateRecipients 更新循环群发任务的接收人
export function cycleSendUpdateRecipients(data) {
    return request({
        url: "/u/cycleSendTask/updateRecipients",
        method: "post",
        data
    })
}