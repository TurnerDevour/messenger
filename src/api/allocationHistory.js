import request from "@/utils/request.js";

// /u/allocationHistory/getAllocationHistoryPage 获取分配记录分页
export function getAllocationHistoryPage(params) {
    return request({
        url: "/u/allocationHistory/getAllocationHistoryPage",
        method: "post",
        params,
    });
}
