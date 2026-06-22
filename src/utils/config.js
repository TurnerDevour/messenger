const isLocalDevelopment = import.meta.env.MODE === "development"

export const apiBaseURL = isLocalDevelopment
    ? import.meta.env.VITE_APP_BASE_API
    : `${window.location.origin}/fbmsapi`

const websocketProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'

export const websocketHost = isLocalDevelopment
    ? import.meta.env.VITE_APP_API_WEBSOCKET
    : `${websocketProtocol}//${window.location.host}/fbmsapi/chat`

const origin = isLocalDevelopment ? import.meta.env.VITE_APP_API_URL : `${window.location.origin}/`
export const staticFileUrl = `${origin}static`

export const msgTypeMap = {
    attachment: '[附件消息]',
    template: '[模板消息]',
};
