import request from "@/utils/request.js";

// /u/violationPayment/getViolationPaymentRecordsPage - 获取违规收款记录分页列表
export function getViolationPaymentRecordsPage(data) {
    return request({
        url: "/u/violationPayment/getViolationPaymentRecordsPage",
        method: "post",
        data,
    });
}

// /u/violationPayment/getPaymentWhiteListPage - 获取收款白名单分页列表
export function getPaymentWhiteListPage(params) {
    return request({
        url: "/u/violationPayment/getPaymentWhiteListPage",
        method: "post",
        params,
    });
}

// /u/violationPayment/addPaymentWhiteList - 添加收款白名单
export function addPaymentWhiteList(params) {
    return request({
        url: "/u/violationPayment/addPaymentWhiteList",
        method: "post",
        params,
    });
}

// /u/violationPayment/recognizeQRCode - 识别二维码
export function scannerQRCode(params) {
    return request({
        url: "/u/violationPayment/recognizeQRCode",
        method: "post",
        params,
    });
}

// /u/violationPayment/updatePaymentWhiteList - 修改收款白名单
export function updatePaymentWhiteList(params) {
    return request({
        url: "/u/violationPayment/updatePaymentWhiteList",
        method: "post",
        params,
    });
}

// /u/violationPayment/deletePaymentWhiteList - 删除收款白名单
export function deletePaymentWhiteList(params) {
    return request({
        url: "/u/violationPayment/deletePaymentWhiteList",
        method: "post",
        params,
    });
}