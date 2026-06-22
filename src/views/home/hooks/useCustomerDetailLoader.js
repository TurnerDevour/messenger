import {getFansDetailById} from "@/api/fans.js";

const pendingCustomerDetailMap = new Map()

export function useCustomerDetailLoader(sessionStore) {
  const loadCustomerDetail = async ({force = false} = {}) => {
    const snapshot = sessionStore.createSessionSnapshot()
    if (!snapshot?.key) {
      sessionStore.setCustomerInfo(null)
      return null
    }

    if (!force && sessionStore.customerInfo && sessionStore.customerInfoSessionKey === snapshot.key) {
      return sessionStore.customerInfo
    }

    if (!force && pendingCustomerDetailMap.has(snapshot.key)) {
      return pendingCustomerDetailMap.get(snapshot.key)
    }

    const requestPromise = (async () => {
      try {
        const res = await getFansDetailById({
          channelId: sessionStore.detailInfo?.channelId,
          channelUserId: sessionStore.detailInfo?.channelUserId,
        })

        if (res.status !== 0) {
          return null
        }

        if (sessionStore.isSessionSnapshotCurrent(snapshot)) {
          sessionStore.setCustomerInfo(res.data)
        }

        return res.data
      } catch (e) {
        console.log(e)
        return null
      } finally {
        if (pendingCustomerDetailMap.get(snapshot.key) === requestPromise) {
          pendingCustomerDetailMap.delete(snapshot.key)
        }
      }
    })()

    pendingCustomerDetailMap.set(snapshot.key, requestPromise)
    return requestPromise
  }

  return {
    loadCustomerDetail,
  }
}

