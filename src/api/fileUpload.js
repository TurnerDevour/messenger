import request from "@/utils/request.js";


// 上传文件 /u/fileUpload/upload
export function uploadFileApi(data) {
    return request({
        url: "/u/fileUpload/upload",
        method: "post",
        data,
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
}