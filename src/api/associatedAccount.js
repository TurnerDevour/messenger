import request from "@/utils/request.js";

// /u/associatedAccount/getSettingBychannelId 根据channelId查询关联客服设置
export function getSettingBychannelId(params) {
    return request({
        url: `/u/associatedAccount/getSettingBychannelId`,
        method: "post",
        params,
    });
}

// /u/associatedAccount/coverSetting 覆盖关联客服设置
export function coverSetting(params, data) {
    return request({
        url: `/u/associatedAccount/coverSetting`,
        method: "post",
        params,
        data,
    });
}

// /u/associatedAccount/getPage 分页查询所有关联客服设置
export function getAssociatedAccountPage(params) {
    return request({
        url: `/u/associatedAccount/getPage`,
        method: "post",
        params,
    });
}
