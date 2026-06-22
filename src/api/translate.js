import request from "@/utils/request.js";

// /u/translate/supportedLanguages 获取支持的语言列表
export const getSupportedLanguages = () => {
    return request({
        url: "/u/translate/supportedLanguages",
        method: "get",
    });
}

// /u/translate/translateCronyMsg 重新翻译收到的消息
export const translateCronyMsg = (params) => {
    return request({
        url: "/u/translate/translateCronyMsg",
        method: "post",
        params,
    });
}

// /u/translate/supportedModels 获取支持的模型列表
export const getSupportedModels = () => {
    return request({
        url: "/u/translate/supportedModels",
        method: "post",
    });
}
