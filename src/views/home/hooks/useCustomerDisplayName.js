import {computed, unref} from 'vue'
import {useUserConfigStore} from '@/store/modules/useUserConfigStore.js'

export const getCustomerDisplayName = (customer, showRemarkName = true, fallback = '客户') => {
  if (!customer) return fallback

  if (!showRemarkName) {
    return customer.nickName || fallback
  }

  return customer.remarkName || customer.nickName || fallback
}

const useSessionListDisplayFlag = (key) => {
  const userConfigStore = useUserConfigStore()

  return computed(() => userConfigStore.sessionListDisplaySettings[key] !== 0)
}

export function useCanShowRemarkName() {
  return useSessionListDisplayFlag('showRemarkName')
}

export function useCanShowCustomerTags() {
  return useSessionListDisplayFlag('showCustomerTags')
}

export function useCanShowSocialAccount() {
  return useSessionListDisplayFlag('showSocialAccount')
}

export function useCanShowCsrName() {
  return useSessionListDisplayFlag('showCsrName')
}

export function useCustomerDisplayName(customerSource, fallback = '客户') {
  const canShowRemarkName = useCanShowRemarkName()

  return computed(() => getCustomerDisplayName(unref(customerSource), canShowRemarkName.value, fallback))
}

