import {computed} from 'vue'

export const SPECIAL_MODE_USER_IDS = [300, 599, 600]

export const isSpecialUserModeUser = (userId) => SPECIAL_MODE_USER_IDS.includes(userId)

export const useSpecialUserMode = (tenantAccountStore) => computed(() => isSpecialUserModeUser(tenantAccountStore.userInfo?.id))


