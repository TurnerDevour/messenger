import request from "@/utils/request.js";
import qs from "qs";

// /u/tenantMaterial/getList 获取租户物料素材列表
export function tenantMaterialGetList(params) {
    return request({
        url: "/u/tenantMaterial/getList",
        method: "post",
        paramsSerializer: params => {
            // 序列化请求参数，不许忽略空值 null，需要把空值 null传递给后端 strictNullHandling: false
            return qs.stringify(params);
        },
        params,
    });
}

// /u/tenantMaterial/addDir 新建目录
export function tenantMaterialAddDirApi(params) {
    return request({
        url: "/u/tenantMaterial/addDir",
        method: "post",
        params
    });
}

// /u/tenantMaterial/deleteDir 删除目录
export function tenantMaterialDeleteDirApi(params) {
    return request({
        url: "/u/tenantMaterial/deleteDir",
        method: "post",
        params
    });
}

// /u/tenantMaterial/delete 删除文件
export function tenantMaterialDeleteApi(params) {
    return request({
        url: "/u/tenantMaterial/delete",
        method: "post",
        params
    });
}

// /u/tenantMaterial/updateName 修改目录/文件
export function tenantMaterialUpdateNameApi(params) {
    return request({
        url: "/u/tenantMaterial/updateName",
        method: "post",
        params
    });
}

// /u/tenantMaterial/uploadFile 上传文件
export function tenantMaterialUploadFileApi(params, data) {
    return request({
        url: "/u/tenantMaterial/uploadFile",
        method: "post",
        params,
        data,
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
}

// /u/tenantMaterial/getDirList 查询目录列表
export function tenantMaterialGetDirListApi(params) {
    return request({
        url: "/u/tenantMaterial/getDirList",
        method: "post",
        params,
        paramsSerializer: params => {
            // 序列化请求参数，不许忽略空值 null，需要把空值 null传递给后端 strictNullHandling: false
            return qs.stringify(params);
        },
    });
}

// /u/tenantMaterial/collect 收藏素材
export function tenantMaterialCollectFromMsgApi(params) {
    return request({
        url: "/u/tenantMaterial/collect",
        method: "post",
        paramsSerializer: params => {
            // 序列化请求参数，不许忽略空值 null，需要把空值 null传递给后端 strictNullHandling: false
            return qs.stringify(params, {arrayFormat: 'repeat'});
        },
        params
    });
}
