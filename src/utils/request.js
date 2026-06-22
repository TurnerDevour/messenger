import axios from 'axios'
import {clearAuthState, useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {ElMessage} from "element-plus";
import router from "@/router/index.js";
import {useTicketStore} from "@/store/modules/useTicketStore.js";
import {apiBaseURL} from "@/utils/config.js";

const baseURL = apiBaseURL

const service = axios.create({
    baseURL,
    timeout: 50000
})

let authMessageShown = false
export const handleLogout = (msg) => {
    clearAuthState()

    router.replace({name: 'login'})

    if (msg && !authMessageShown) {
        authMessageShown = true
        ElMessage.error(msg)
    }
}

let transportMessageShown = false
const showTransportErrorMessage = (message) => {
    if (!message || transportMessageShown) return

    transportMessageShown = true
    ElMessage.error({
        message,
        onClose: () => {
            transportMessageShown = false
        }
    })
}

const getTransportErrorMessage = (error) => {
    const httpStatus = error?.response?.status
    const serverMessage = error?.response?.data?.errorMsg || error?.response?.data?.message

    if (serverMessage) {
        return serverMessage
    }

    if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout')) {
        return '请求超时，请稍后重试'
    }

    if (!navigator.onLine) {
        return '网络连接已断开，请检查网络后重试'
    }

    if (!error?.response) {
        return '网络异常，请稍后重试'
    }

    switch (httpStatus) {
        case 500:
            return '服务器开小差了，请稍后重试'
        case 502:
        case 503:
        case 504:
            return '服务器升级中，请稍后再试'
        case 404:
            return '请求地址不存在，请检查后重试'
        default:
            return `请求失败${httpStatus ? `（${httpStatus}）` : ''}`
    }
}

service.interceptors.request.use((config) => {
    const tenantAccountStore = useTenantAccountStore()
    const ticketStore = useTicketStore()
    if (!config.ticketTokenAuth && !config.skipAuth && tenantAccountStore.token) {
        config.headers['token'] = tenantAccountStore.token
    }

    if (!config.skipAuth && config.ticketTokenAuth) {
        config.headers['X-Ticket-Token'] = ticketStore.ticketToken
    }

    return config
}, (error) => {
    return Promise.reject(error)
})

service.interceptors.response.use((response) => {
    const {errorMsg, status} = response.data

    if (response.config?.responseType === "blob") {
        return response.data
    }

    if (status === -11000 || status === -403) {
        handleLogout(errorMsg)
    } else if (status === -405) {
        ElMessage.error(errorMsg)
        const ticketStore = useTicketStore()
        ticketStore.ticketToken = ''
        router.go(0)
    } else if (status !== 0) {
        ElMessage.error(errorMsg)
    }
    return response.data
}, (error) => {
    const message = getTransportErrorMessage(error)

    if (!error?.config?.skipGlobalErrorMessage) {
        showTransportErrorMessage(message)
    }

    return Promise.reject(error)
})

export default service
