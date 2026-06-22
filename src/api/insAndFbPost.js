import request from "@/utils/request.js";

// /u/inspost/hideComment // 隐藏instagram评论
export const hideInspostComment = (params) => {
    return request({
        url: '/u/inspost/hideComment',
        method: 'post',
        params
    });
}

// /u/inspost/showComment // 显示instagram评论
export const showInspostComment = (params) => {
    return request({
        url: '/u/inspost/showComment',
        method: 'post',
        params
    });
}

// /u/fbpost/hideComment // 隐藏facebook评论
export const hideFbpostComment = (params) => {
    return request({
        url: '/u/fbpost/hideComment',
        method: 'post',
        params
    });
}

// /u/fbpost/showComment // 显示facebook评论
export const showFbpostComment = (params) => {
    return request({
        url: '/u/fbpost/showComment',
        method: 'post',
        params
    });
}

// /u/inspost/deleteComment // 删除instagram评论
export const deleteInspostComment = (params) => {
    return request({
        url: '/u/inspost/deleteComment',
        method: 'post',
        params
    });
}

// /u/fbpost/deleteComment // 删除facebook评论
export const deleteFbpostComment = (params) => {
    return request({
        url: '/u/fbpost/deleteComment',
        method: 'post',
        params
    });
}

// /u/fbpost/likeComment // 点赞facebook评论
export const likeFbpostComment = (params) => {
    return request({
        url: '/u/fbpost/likeComment',
        method: 'post',
        params
    });
}

// /u/fbpost/unlikeComment // 取消点赞facebook评论
export const unlikeFbpostComment = (params) => {
    return request({
        url: '/u/fbpost/unlikeComment',
        method: 'post',
        params
    });
}

// /u/fbpost/replyComment // 回复facebook评论
export const replyFbpostComment = (params) => {
    return request({
        url: '/u/fbpost/replyComment',
        method: 'post',
        params
    });
}

// /u/inspost/replyComment // 回复instagram评论
export const replyInspostComment = (params) => {
    return request({
        url: '/u/inspost/replyComment',
        method: 'post',
        params
    });
}