import {defineStore} from 'pinia'
import {getAccountNameApi, logoutApi, tenantAccountLoginApi} from "@/api/tenantAccount.js";
import router from "@/router/index.js";
import useWebsocket from "@/hooks/useWebsocket.js";
import {useNavStore} from './useNavStore.js'
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useTicketStore} from "@/store/modules/useTicketStore.js";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";
import {isSpecialUserModeUser} from "@/hooks/useSpecialUserMode.js";
import {
    CUSTOMER_LOGIN_REDIRECT_FLAG,
    removePersistedAuthState,
    TENANT_ACCOUNT_PERSIST_KEY
} from "@/store/modules/persistKeys.js";


export const clearAuthState = () => {
    const tenantAccountStore = useTenantAccountStore()
    const navStore = useNavStore()
    const sessionStore = useSessionStore()
    const ticketStore = useTicketStore()
    const translateStore = useTranslateStore()

    sessionStore.$reset()
    navStore.$reset()
    ticketStore.$reset()
    translateStore.$reset()
    tenantAccountStore.$reset()

    removePersistedAuthState()
}

export const useTenantAccountStore = defineStore('tenantAccountStore', () => {
    const token = ref('')
    const accountName = ref('')
    const isCollapsed = ref(true)
    const userInfo = ref(null)
    const ws = useWebsocket()

    // 登录
    const handleLogin = async (params) => {
        const navStore = useNavStore()
        try {
            const res = await tenantAccountLoginApi(params)
            if (res.status === 0) {
                accountName.value = res.data.accountName
                token.value = res.data.token
                navStore.tabIndex = 0
                await getUserInfo()
            }
        } catch (e) {
            console.log(e)
        }
    }
    // 获取用户信息
    const getUserInfo = async () => {
        try {
            const res = await getAccountNameApi()
            if (res.status === 0) {
                userInfo.value = res.data
                if (isSpecialUserModeUser(userInfo.value?.id)) {
                    window.sessionStorage.setItem(CUSTOMER_LOGIN_REDIRECT_FLAG, '1')
                } else {
                    window.sessionStorage.removeItem(CUSTOMER_LOGIN_REDIRECT_FLAG)
                }
                if (userInfo.value?.roleId === 1 || userInfo.value?.roleId === 2) {
                    await router.push('/admin')
                } else {
                    await router.push('/home')
                }
            }
        } catch (e) {
            console.log(e)
        }
    }
    // 获取用户信息（仅存储）
    const getUserInfoStorage = async () => {
        try {
            const res = await getAccountNameApi()
            if (res.status === 0) {
                userInfo.value = res.data
            }
        } catch (e) {
            console.log(e)
        }
    }

    const toggleCollapse = () => {
        isCollapsed.value = !isCollapsed.value;
    }

    const $reset = () => {
        token.value = ''
        accountName.value = ''
        isCollapsed.value = true
        userInfo.value = null
        ws.disconnect()
    }

    // 退出登录
    const logout = async () => {
        try {
            await logoutApi()
        } catch (e) {
            console.log(e)
        } finally {
            clearAuthState()
            await router.replace({name: 'login'})
        }
    }

    return {
        token,
        accountName,
        userInfo,
        isCollapsed,
        handleLogin,
        getUserInfo,
        getUserInfoStorage,
        logout,
        toggleCollapse,
        $reset
    }
}, {
    persist: {
        enabled: true,
        strategies: [
            {
                key: TENANT_ACCOUNT_PERSIST_KEY,
                storage: window.sessionStorage,
            }
        ]
    }
})
