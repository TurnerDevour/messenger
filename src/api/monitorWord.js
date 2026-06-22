import request from "@/utils/request.js";
import qs from "qs";

// /u/monitorWord/sensitiveWords/page - 获取敏感词分页列表
export function getSensitiveWordsPage(data) {
    return request({
        url: "/u/monitorWord/sensitiveWords/page",
        method: "post",
        data,
    });
}

// /u/monitorWord/addSensitiveWords - 添加敏感词
export function addSensitiveWords(data) {
    return request({
        url: "/u/monitorWord/addSensitiveWords",
        method: "post",
        data,
    });
}

// /u/monitorWord/updateSensitiveWords - 修改敏感词
export function updateSensitiveWords(params) {
    return request({
        url: "/u/monitorWord/updateSensitiveWords",
        method: "post",
        params,
    });
}

// /u/monitorWord/getSensitiveWordsDetail - 获取敏感词详情
export function getSensitiveWordsDetail(params) {
    return request({
        url: "/u/monitorWord/getSensitiveWordsDetail",
        method: "post",
        params,
    });
}

// /u/monitorWord/deleteSensitiveWords - 删除敏感词
export function deleteSensitiveWords(params) {
    return request({
        url: "/u/monitorWord/deleteSensitiveWords",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/monitorWord/getSensitiveTriggersPage - 获取敏感词触发分页列表
export function getSensitiveTriggersPage(data) {
    return request({
        url: "/u/monitorWord/getSensitiveTriggersPage",
        method: "post",
        data,
    });
}

// /u/monitorWord/batchUpdateTriggeredWords - 批量更新触发状态
export function batchUpdateTriggeredWords(params) {
    return request({
        url: "/u/monitorWord/batchUpdateTriggeredWords",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}