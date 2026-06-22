import dayjs from 'dayjs'
import {ref} from 'vue'
import {getFansSessionPage} from '@/api/fans.js'
import {debounce} from '@/utils/tools.js'

export function useHomeContactSessionList({sessionStore, selectedMenu, restoreContactScrollIfNeeded}) {
  const replystatus = ref(null)
  const keyTxt = ref(null)
  const tagIds = ref([])
  const createTime = ref(null)
  const createTimeEnd = ref(null)
  const lastChatTime = ref(null)
  const lastChatTimeEnd = ref(null)
  const current = ref(1)
  const size = ref(100)
  const pages = ref(0)
  const cronyLoading = ref(false)
  const isLoadingMore = ref(false)
  const cronySessionList = ref([])
  const latestCronyRequestId = ref(0)
  const _selectedChannelTypeFansList = ref([])
  const _selectedChannelIds = ref([])
  const _selectedAccountIds = ref([0])

  const sortByTopAndTime = (list) => {
    return [...list].sort((a, b) => {
      const atop = a.settop !== 0 ? 1 : 0
      const btop = b.settop !== 0 ? 1 : 0
      if (atop !== btop) return btop - atop

      const at = dayjs(a._lastChatTimeRaw || a.lastChatTime).valueOf()
      const bt = dayjs(b._lastChatTimeRaw || b.lastChatTime).valueOf()
      return bt - at
    })
  }

  const buildCronyListParams = (currentPage) => {
    const selectedGroupId = sessionStore?.selectedGroupId
    const groupId = sessionStore?.groupId

    return {
      groupId,
      data: {
        keyTxt: keyTxt.value,
        tagIds: tagIds.value,
        channelIds: _selectedChannelIds.value,
        channelAndTypes: _selectedChannelTypeFansList.value,
        createTime: createTime.value,
        createTimeEnd: createTimeEnd.value,
        lastChatTime: lastChatTime.value,
        lastChatTimeEnd: lastChatTimeEnd.value,
        groupId,
        settop: selectedGroupId === 1 ? 1 : null,
        setcollect: selectedGroupId === 2 ? 1 : null,
        setquiet: selectedGroupId === 3 ? 1 : null,
        setinvalid: selectedGroupId === 4 ? 1 : null,
        replystatus: replystatus.value,
        current: currentPage,
        size: size.value,
      },
    }
  }

  const formatChatDate = () => {
    const now = dayjs()
    const today = now.format('YYYY-MM-DD')
    const yesterday = now.subtract(1, 'day').format('YYYY-MM-DD')
    const currentYear = now.year()

    cronySessionList.value.forEach(item => {
      const t = dayjs(item.lastChatTime)
      if (!t.isValid()) return
      const dateStr = t.format('YYYY-MM-DD')

      if (dateStr === today) {
        item.lastChatTime = t.format('HH:mm')
      } else if (dateStr === yesterday) {
        item.lastChatTime = '昨天'
      } else if (t.year() === currentYear) {
        item.lastChatTime = t.format('MM月DD日')
      } else {
        item.lastChatTime = t.format('YYYY年MM月DD日')
      }
    })
  }

  const formatLastTime = (data, item, lastTime = 'createTime') => {
    const now = dayjs()
    item._lastChatTimeRaw = data[lastTime] || now.format('YYYY-MM-DD HH:mm:ss')
    const today = now.format('YYYY-MM-DD')
    const yesterday = now.subtract(1, 'day').format('YYYY-MM-DD')
    const currentYear = now.year()
    const t = dayjs(data[lastTime])

    if (!t.isValid()) return
    const dateStr = t.format('YYYY-MM-DD')
    if (dateStr === today) {
      item.lastChatTime = t.format('HH:mm')
    } else if (dateStr === yesterday) {
      item.lastChatTime = '昨天'
    } else if (t.year() === currentYear) {
      item.lastChatTime = t.format('MM月DD日')
    } else {
      item.lastChatTime = t.format('YYYY年MM月DD日')
    }
  }

  const getCronyList = debounce(async (isLoadMore = false, options = {}) => {
    const {keepList = false} = options
    if (isLoadMore) {
      if (cronyLoading.value) return
      if (current.value >= pages.value) return
    }

    const requestId = ++latestCronyRequestId.value
    const requestPage = isLoadMore ? current.value + 1 : 1
    const {groupId, data} = buildCronyListParams(requestPage)
    cronyLoading.value = true
    isLoadingMore.value = isLoadMore

    try {
      if (!isLoadMore) {
        current.value = 1
        isLoadingMore.value = false
        if (!keepList) {
          cronySessionList.value = []
        }
      }

      const res = await getFansSessionPage(data)
      if (requestId !== latestCronyRequestId.value) return

      pages.value = res.data.pages

      if (res.status === 0) {
        current.value = requestPage
        const records = res.data.records.map(r => ({
          ...r,
          _lastChatTimeRaw: r.lastChatTime,
        }))
        const merged = isLoadMore
          ? [...cronySessionList.value, ...records]
          : records

        cronySessionList.value = sortByTopAndTime(merged)

        if (sessionStore.detailInfo?.id) {
          const idx = cronySessionList.value.findIndex(item => item.id === sessionStore.detailInfo.id)
          if (idx !== -1) {
            sessionStore.setDetailInfo(cronySessionList.value[idx])
          }
        }

        if (groupId === null) {
          sessionStore.allCronyCount = res.data.total
        }
        formatChatDate()
        restoreContactScrollIfNeeded()
      }
    } catch (e) {
      console.log(e)
    } finally {
      if (requestId === latestCronyRequestId.value) {
        cronyLoading.value = false
        isLoadingMore.value = false
      }
    }
  }, 300)

  const createTargetIdSet = (fansIds) => {
    return new Set((Array.isArray(fansIds) ? fansIds : [fansIds]).filter(id => id != null).map(id => String(id)))
  }

  const applyLocalSessionStateUpdate = ({
    fansIds,
    updateMatchedItem,
    shouldContinue = ({hasMatchedItem}) => hasMatchedItem,
    filterList = (list) => list,
    sortList = false,
  }) => {
    const targetIds = createTargetIdSet(fansIds)
    if (targetIds.size === 0) return

    let hasMatchedItem = false

    for (const item of cronySessionList.value) {
      if (!targetIds.has(String(item.id))) continue
      updateMatchedItem(item)
      hasMatchedItem = true
    }

    if (selectedMenu.value && targetIds.has(String(selectedMenu.value.id))) {
      updateMatchedItem(selectedMenu.value)
    }

    const detailSession = sessionStore.detailInfo
    const detailId = detailSession?.id
    if (detailId && targetIds.has(String(detailId))) {
      updateMatchedItem(sessionStore.detailInfo)
    }

    if (!shouldContinue({hasMatchedItem, detailId, targetIds})) return

    const nextList = filterList(cronySessionList.value)
    cronySessionList.value = sortList ? sortByTopAndTime(nextList) : nextList
    cronySessionList.value = sortByTopAndTime(nextList)

    if (detailId) {
      const currentItem = cronySessionList.value.find(item => String(item.id) === String(detailId))
      if (currentItem) {
        sessionStore.setDetailInfo(currentItem)
      }
    }

    restoreContactScrollIfNeeded()
  }

  const updateLocalTopState = (fansIds, isTop) => {
    const nextTopValue = isTop ? 1 : 0

    applyLocalSessionStateUpdate({
      fansIds,
      updateMatchedItem: (item) => {
        item.settop = nextTopValue
      },
      shouldContinue: ({hasMatchedItem}) => hasMatchedItem || (sessionStore.selectedGroupId === 1 && !isTop),
      filterList: (list) => {
        if (sessionStore.selectedGroupId === 1 && !isTop) {
          return list.filter(item => item.settop !== 0)
        }
        return list
      },
      sortList: true,
    })
  }

  const updateLocalCollectState = (fansIds, isCollect) => {
    const nextCollectValue = isCollect ? 1 : 0

    applyLocalSessionStateUpdate({
      fansIds,
      updateMatchedItem: (item) => {
        item.setcollect = nextCollectValue
      },
      shouldContinue: ({hasMatchedItem}) => hasMatchedItem || (sessionStore.selectedGroupId === 2 && !isCollect),
      filterList: (list) => {
        if (sessionStore.selectedGroupId === 2 && !isCollect) {
          return list.filter(item => item.setcollect !== 0)
        }
        return list
      },
    })
  }

  const updateLocalQuietState = (fansIds, isQuiet) => {
    const nextQuietValue = isQuiet ? 1 : 0

    applyLocalSessionStateUpdate({
      fansIds,
      updateMatchedItem: (item) => {
        item.setquiet = nextQuietValue
      },
      shouldContinue: ({hasMatchedItem}) => hasMatchedItem || (sessionStore.selectedGroupId === 3 && !isQuiet),
      filterList: (list) => {
        if (sessionStore.selectedGroupId === 3 && !isQuiet) {
          return list.filter(item => item.setquiet !== 0)
        }
        return list
      },
    })
  }

  const updateLocalInvalidState = (fansIds, isInvalid) => {
    const nextInvalidValue = isInvalid ? 1 : 0

    applyLocalSessionStateUpdate({
      fansIds,
      updateMatchedItem: (item) => {
        item.setinvalid = nextInvalidValue
      },
      shouldContinue: ({hasMatchedItem}) => hasMatchedItem || (sessionStore.selectedGroupId === 4 && !isInvalid),
      filterList: (list) => {
        if (sessionStore.selectedGroupId === 4 && !isInvalid) {
          return list.filter(item => item.setinvalid !== 0)
        }
        return list
      },
    })
  }

  const updateLocalUnreadState = (fansIds, isRead) => {
    const getNextUnreadQty = (currentUnreadQty) => {
      if (isRead) return 0
      return Number(currentUnreadQty) > 0 ? currentUnreadQty : 1
    }

    applyLocalSessionStateUpdate({
      fansIds,
      updateMatchedItem: (item) => {
        item.unreadQty = getNextUnreadQty(item.unreadQty)
      },
      filterList: (list) => {
        if (replystatus.value === 2 && isRead) {
          return list.filter(item => Number(item.unreadQty) > 0)
        }
        return list
      },
    })
  }

  const updateLocalContactProfileState = (fansIds, profile = {}) => {
    const {avatar, nickName} = profile

    applyLocalSessionStateUpdate({
      fansIds,
      updateMatchedItem: (item) => {
        if (avatar != null) {
          item.avatar = avatar
        }
        if (nickName != null) {
          item.nickName = nickName
        }
      },
      shouldContinue: () => false,
    })
  }

  return {
    replystatus,
    keyTxt,
    tagIds,
    createTime,
    createTimeEnd,
    lastChatTime,
    lastChatTimeEnd,
    current,
    size,
    pages,
    cronyLoading,
    isLoadingMore,
    cronySessionList,
    _selectedChannelTypeFansList,
    _selectedChannelIds,
    _selectedAccountIds,
    getCronyList,
    sortByTopAndTime,
    formatLastTime,
    updateLocalTopState,
    updateLocalCollectState,
    updateLocalQuietState,
    updateLocalInvalidState,
    updateLocalUnreadState,
    updateLocalContactProfileState,
  }
}

