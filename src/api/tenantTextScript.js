import request from "@/utils/request.js";
import qs from "qs";

// /u/tenantTextscript/getTextscriptList 获取个人、公共话术列表
export function getTextscriptList(params) {
    return request({
        url: "/u/tenantTextscript/getTextscriptList",
        method: "post",
        params
    });
}

// /u/tenantTextscript/addOrUpdateType 添加或修改话术分组
export function addOrUpdateType(params) {
    return request({
        url: "/u/tenantTextscript/addOrUpdateType",
        method: "post",
        params
    });
}

// /u/tenantTextscript/addOrUpdateTextscript 添加或修改话术
export function addOrUpdateTextscript(params) {
    return request({
        url: "/u/tenantTextscript/addOrUpdateTextscript",
        method: "post",
        params
    });
}

// /u/tenantTextscript/deleteType 删除话术分组
export function deleteType(params) {
    return request({
        url: "/u/tenantTextscript/deleteType",
        method: "post",
        params
    });
}

// /u/tenantTextscript/delete 删除话术
export function deleteTextscript(params) {
    return request({
        url: "/u/tenantTextscript/delete",
        method: "post",
        params
    });
}

// /u/tenantTextscript/getAllType 获取所有话术分组
export function getAllType(params) {
    return request({
        url: "/u/tenantTextscript/getAllType",
        method: "post",
        params
    });
}

// /u/tenantTextscript/getPublicPage 获取公共话术分页
export function getPublicPage(params) {
    return request({
        url: "/u/tenantTextscript/getPublicPage",
        method: "post",
        params
    });
}

// /u/tenantTextscript/batDelete 批量删除话术
export function batDelete(params) {
    return request({
        url: "/u/tenantTextscript/batDelete",
        method: "post",
        params,
        paramsSerializer: (params) => {
            return qs.stringify(params, {arrayFormat: 'repeat'});
        }
    });
}
