import {ElMessage} from 'element-plus'
import {setCollect, setInvalid, setQuiet, setReadUnRead, setTop} from '@/api/cronyGroup.js'

export function useHomeContactSessionActions({
  maxBatchCount,
  sessionStore,
  closeMenu,
  markContactScrollForRestore,
  isBatchSelectionEmpty,
  getActionFansIds,
  handleCloseBatchOperation,
  closeBatchOperationWithoutReload,
  updateLocalTopState,
  updateLocalCollectState,
  updateLocalQuietState,
  updateLocalUnreadState,
  updateLocalInvalidState,
}) {
  const handleSetTop = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()
    const fansIds = getActionFansIds()
    const res = await setTop({
      fansIds,
      settop: true,
    })
    if (res.status === 0) {
      ElMessage.success('已置顶')
      handleCloseBatchOperation()
      updateLocalTopState(fansIds, true)
      sessionStore.getAllGroupList()
    }
  }

  const handleCancelSetTop = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()
    const fansIds = getActionFansIds()
    const res = await setTop({
      fansIds,
      settop: false,
    })
    if (res.status === 0) {
      ElMessage.info('已取消置顶')
      handleCloseBatchOperation()
      updateLocalTopState(fansIds, false)
      sessionStore.getAllGroupList()
    }
  }

  const handleSetCollect = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()
    const fansIds = getActionFansIds()
    const res = await setCollect({
      fansIds,
      collect: true,
    })
    if (res.status === 0) {
      ElMessage.success('已收藏')
      handleCloseBatchOperation()
      updateLocalCollectState(fansIds, true)
      sessionStore.getAllGroupList()
    }
  }

  const handleCancelSetCollect = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()
    const fansIds = getActionFansIds()
    const res = await setCollect({
      fansIds,
      collect: false,
    })
    if (res.status === 0) {
      ElMessage.info('已取消收藏')
      handleCloseBatchOperation()
      updateLocalCollectState(fansIds, false)
      sessionStore.getAllGroupList()
    }
  }

  const handleSetQuiet = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()
    const fansIds = getActionFansIds()
    const res = await setQuiet({
      fansIds,
      quiet: true,
    })
    if (res.status === 0) {
      ElMessage.success('已打开消息免打扰')
      handleCloseBatchOperation()
      updateLocalQuietState(fansIds, true)
      sessionStore.getAllGroupList()
    }
  }

  const handleCancelSetQuiet = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()
    try {
      const fansIds = getActionFansIds()
      const res = await setQuiet({
        fansIds,
        quiet: false,
      })
      if (res.status === 0) {
        ElMessage.info('已关闭消息免打扰')
        handleCloseBatchOperation()
        updateLocalQuietState(fansIds, false)
        sessionStore.getAllGroupList()
      }
    } catch (e) {
      console.log(e)
    }
  }

  const handleSetRead = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()

    try {
      const fansIds = getActionFansIds()
      const res = await setReadUnRead({
        fansIds,
        isRead: true,
      })
      if (res.status === 0) {
        closeBatchOperationWithoutReload()
        updateLocalUnreadState(fansIds, true)
        sessionStore.getAllGroupList()
      }
    } catch (e) {
      console.log(e)
    }
  }

  const handleSetUnRead = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()

    try {
      const fansIds = getActionFansIds()
      const res = await setReadUnRead({
        fansIds,
        isRead: false,
      })
      if (res.status === 0) {
        closeBatchOperationWithoutReload()
        updateLocalUnreadState(fansIds, false)
        sessionStore.getAllGroupList()
      }
    } catch (e) {
      console.log(e)
    }
  }

  const handleSetInvalid = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()
    const fansIds = getActionFansIds()
    const res = await setInvalid({
      fansIds,
      invalid: true,
    })
    if (res.status === 0) {
      ElMessage.success('标记成功')
      closeBatchOperationWithoutReload()
      updateLocalInvalidState(fansIds, true)
      sessionStore.getAllGroupList()
    }
  }

  const handleCancelSetInvalid = async () => {
    closeMenu()
    if (isBatchSelectionEmpty(maxBatchCount)) return
    markContactScrollForRestore()
    const fansIds = getActionFansIds()
    const res = await setInvalid({
      fansIds,
      invalid: false,
    })
    if (res.status === 0) {
      ElMessage.info('已取消标记')
      closeBatchOperationWithoutReload()
      updateLocalInvalidState(fansIds, false)
      sessionStore.getAllGroupList()
    }
  }

  return {
    handleSetTop,
    handleCancelSetTop,
    handleSetCollect,
    handleCancelSetCollect,
    handleSetQuiet,
    handleCancelSetQuiet,
    handleSetRead,
    handleSetUnRead,
    handleSetInvalid,
    handleCancelSetInvalid,
  }
}

