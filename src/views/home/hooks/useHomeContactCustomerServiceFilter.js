import {computed, ref} from 'vue'
import {getAllGroupApi, getSubAccountPageApi, setProxyTenantAccount} from '@/api/tenantAccount.js'
import {useSpecialUserMode} from '@/hooks/useSpecialUserMode.js'

export function useHomeContactCustomerServiceFilter({sessionStore, tenantAccountStore, refreshData}) {
  const groupList = ref([])
  const loading = ref(false)
  const csDataList = ref([])
  const csTotal = ref(0)
  const popoverVisible2 = ref(false)
  const isSpecialUserMode = useSpecialUserMode(tenantAccountStore)
  const allCustomerServiceSelected = ref(false)
  const _allCustomerServiceSelected = ref(false)
  const selectedCustomerServiceIds = ref([])
  const queryForm = ref({
    groupId: null,
    employeeName: null,
    page: {
      current: 1,
      size: 100,
    },
  })

  const selectedCustomerServiceCount = computed(() => {
    return allCustomerServiceSelected.value ? csTotal.value : selectedCustomerServiceIds.value.length
  })

  const latestTabLabel = computed(() => {
    if (_allCustomerServiceSelected.value) {
      return isSpecialUserMode.value ? 'All' : '全部客服'
    }

    const selectedIds = sessionStore.selectedCustomerServiceIds || []
    const currentUserId = tenantAccountStore.userInfo?.id

    if (selectedIds.length > 1) {
      return isSpecialUserMode.value ? 'Filter' : '筛选客服'
    }

    if (selectedIds.length === 1 && currentUserId != null && String(selectedIds[0]) !== String(currentUserId)) {
      return isSpecialUserMode.value ? 'Filter' : '筛选客服'
    }

    return isSpecialUserMode.value ? 'My' : '我的'
  })

  const isAllCustomerServiceActive = computed(() => allCustomerServiceSelected.value)

  const getDefaultCustomerServiceIds = () => {
    return tenantAccountStore.userInfo?.id != null
      ? [tenantAccountStore.userInfo.id]
      : []
  }

  const resetCustomerServiceSelectionToDefault = () => {
    allCustomerServiceSelected.value = false
    selectedCustomerServiceIds.value = getDefaultCustomerServiceIds()
  }

  const getGroupList = async () => {
    try {
      const res = await getAllGroupApi()
      if (res.status === 0) {
        groupList.value = res.data.group.filter(item => !item.isDefault)
      }
    } catch (e) {
      console.log(e)
    }
  }

  const getSubAccountDataList = async () => {
    try {
      loading.value = true
      const res = await getSubAccountPageApi(queryForm.value)
      if (res.status === 0) {
        const records = Array.isArray(res.data.records) ? res.data.records : []

        if (tenantAccountStore.userInfo?.permProxyUser === 0) {
          const currentUserId = tenantAccountStore.userInfo?.id
          const currentUserRecord = currentUserId != null
            ? records.find(item => item.id === currentUserId)
            : null

          csDataList.value = currentUserRecord ? [currentUserRecord] : []
          csTotal.value = csDataList.value.length
        } else {
          csDataList.value = records
          csTotal.value = res.data.total
        }
      }
    } catch (e) {
      loading.value = false
      console.log(e)
    } finally {
      loading.value = false
    }
  }

  const getResolvedCustomerServiceIds = async () => {
    if (!_allCustomerServiceSelected.value) {
      return [...sessionStore.selectedCustomerServiceIds]
    }

    if (csDataList.value.length > 0 && csDataList.value.length >= csTotal.value) {
      return csDataList.value.map(item => item.id)
    }

    const res = await getSubAccountPageApi({
      ...queryForm.value,
      page: {
        current: 1,
        size: 100,
      },
    })

    if (res.status !== 0) {
      return []
    }

    const records = Array.isArray(res.data.records) ? res.data.records : []

    if (tenantAccountStore.userInfo?.permProxyUser === 0) {
      const currentUserId = tenantAccountStore.userInfo?.id
      return currentUserId != null
        ? records.filter(item => item.id === currentUserId).map(item => item.id)
        : []
    }

    return records.map(item => item.id)
  }

  const setCustomerServiceProxy = async () => {
    try {
      const accountIds = await getResolvedCustomerServiceIds()
      const accountIdStr = accountIds.join(',')
      const res = await setProxyTenantAccount({
        accountIds: accountIdStr || null,
      })
      if (res.status === 0) {
        popoverVisible2.value = false
        refreshData()
      }
    } catch (e) {
      console.log(e)
    }
  }

  const showCustomerServicePopover = () => {
    if (_allCustomerServiceSelected.value) {
      allCustomerServiceSelected.value = true
      selectedCustomerServiceIds.value = []
    } else if (sessionStore.selectedCustomerServiceIds.length > 0) {
      allCustomerServiceSelected.value = false
      selectedCustomerServiceIds.value = [...sessionStore.selectedCustomerServiceIds]
    } else {
      resetCustomerServiceSelectionToDefault()
    }
    getGroupList()
    getSubAccountDataList()
  }

  const hideCustomerServicePopover = () => {}

  const isCustomerServiceSelected = (id) => selectedCustomerServiceIds.value.includes(id)

  const toggleAllCustomerService = () => {
    allCustomerServiceSelected.value = true
    selectedCustomerServiceIds.value = []
  }

  const toggleCustomerService = (item) => {
    allCustomerServiceSelected.value = false
    const index = selectedCustomerServiceIds.value.indexOf(item.id)
    if (index === -1) {
      selectedCustomerServiceIds.value.push(item.id)
    } else {
      selectedCustomerServiceIds.value.splice(index, 1)
    }
  }

  const handleResetCustomerServiceFilter = async () => {
    queryForm.value.groupId = null
    queryForm.value.employeeName = null
    resetCustomerServiceSelectionToDefault()

    _allCustomerServiceSelected.value = false
    sessionStore.setSelectedCustomerServiceIds(getDefaultCustomerServiceIds())

    if (tenantAccountStore.userInfo?.permProxyUser !== 0) {
      await setCustomerServiceProxy()
    } else {
      popoverVisible2.value = false
      refreshData()
    }

    sessionStore.setDetailInfo(null)
  }

  const handleCustomerServiceFilter = async () => {
    if (!allCustomerServiceSelected.value && selectedCustomerServiceIds.value.length === 0) {
      resetCustomerServiceSelectionToDefault()
    }
    _allCustomerServiceSelected.value = allCustomerServiceSelected.value
    sessionStore.setSelectedCustomerServiceIds(selectedCustomerServiceIds.value)
    popoverVisible2.value = false
    if (tenantAccountStore.userInfo?.permProxyUser !== 0) await setCustomerServiceProxy()

    sessionStore.setDetailInfo(null)
  }

  return {
    groupList,
    loading,
    csDataList,
    csTotal,
    popoverVisible2,
    allCustomerServiceSelected,
    _allCustomerServiceSelected,
    selectedCustomerServiceIds,
    selectedCustomerServiceCount,
    latestTabLabel,
    queryForm,
    isAllCustomerServiceActive,
    getSubAccountDataList,
    showCustomerServicePopover,
    hideCustomerServicePopover,
    isCustomerServiceSelected,
    toggleAllCustomerService,
    toggleCustomerService,
    handleResetCustomerServiceFilter,
    handleCustomerServiceFilter,
  }
}

