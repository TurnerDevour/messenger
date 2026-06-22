import request from "@/utils/request.js";
import qs from "qs";

// /tenantInfo/getAllCountries 获取所有国家/地区信息
export function getAllCountries() {
    return request({
        url: "/tenantInfo/getAllCountries",
        method: "post",
    });
}

// /u/tenantInfo/getTenantInfo 获取租户信息
export function getTenantInfo() {
    return request({
        url: "/u/tenantInfo/getTenantInfo",
        method: "post",
    });
}

// /u/tenantInfo/updateTenantInfo 更新租户信息
export function updateTenantInfo(params) {
    return request({
        url: "/u/tenantInfo/updateTenantInfo",
        method: "post",
        params,
    });
}

// /u/channel/getPage 获取渠道分页信息
export function getChannelPage(params) {
    return request({
        url: "/u/channel/getPage",
        method: "post",
        params,
        paramsSerializer: function (params) {
            return qs.stringify(params, {arrayFormat: 'repeat'})
        }
    });
}

// /u/channel/countChannelType 统计渠道类型
export function countChannelType() {
    return request({
        url: "/u/channel/countChannelType",
        method: "post",
    });
}

