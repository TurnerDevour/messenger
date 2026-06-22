<script setup>
import useSessionRequestGuard from "@/hooks/useSessionRequestGuard.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {batchUpdateFansInfo, duplicateFansRelation, updateCronyById} from "@/api/fans.js";
import {Edit, InfoFilled, Refresh, Tickets} from "@element-plus/icons-vue";
import {staticFileUrl} from "@/utils/config.js";
import emitter from "@/hooks/useEventBus.js";
import {UPDATE_CONTACT_INFO, UPDATE_CONTACT_INFO_TYPES, UPDATE_REPEAT_FANS_TAG} from "@/utils/EventConfig.js";
import SvgIcon from "@/components/SvgIcon/index.vue";
import {setCollect, setInvalid, setQuiet, setTop} from "@/api/cronyGroup.js";
import {ElMessage} from "element-plus";
import {batchAddUserTags, listUserTags, overrideUserTags} from "@/api/userTag.js";
import SetTagDialog from "@/views/home/dialog/SetTagDialog.vue";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useCustomerDetailLoader} from "@/views/home/hooks/useCustomerDetailLoader.js";
import ServiceRecordDialog from "@/components/ServiceRecordDialog/ServiceRecordDialog.vue";

const sessionStore = useSessionStore()
const {begin: beginSessionRequest} = useSessionRequestGuard(sessionStore)
const tenantAccountStore = useTenantAccountStore()
const {tableHeight} = useTableHeight()
const scrollWrapperRef = ref()
const {availableHeight: friendDetailScrollHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: scrollWrapperRef,
  minHeight: 180,
  offset: 0,
})
const {loadCustomerDetail} = useCustomerDetailLoader(sessionStore)

// 获取好友详情
const cronyInfo = ref(null)
const allCronyList = ref([])
const unmarkedCronyList = ref([])
const markedCronyList = ref([])
const buildFallbackCronyDetail = (sessionDetail = sessionStore.detailInfo) => {
  if (!sessionDetail) return null

  return {
    ...sessionDetail,
    __isFallbackDetail: true,
    remark: sessionDetail.remark ?? '',
    duplicateCustomers: Array.isArray(sessionDetail.duplicateCustomers) ? sessionDetail.duplicateCustomers : [],
    channelAvatar: sessionDetail.channelAvatar ?? sessionDetail.avatar ?? '',
  }
}

const syncDuplicateCustomerState = (duplicateCustomers = [], options = {}) => {
  const {fallbackMarkedCount = null} = options
  allCronyList.value = duplicateCustomers
  unmarkedCronyList.value = duplicateCustomers.filter(item => item.duplicateFanStatus === 0)
  markedCronyList.value = duplicateCustomers.filter(item => item.duplicateFanStatus === 1)

  const markedCount = typeof fallbackMarkedCount === 'number'
      ? fallbackMarkedCount
      : duplicateCustomers.reduce((count, item) => {
        return item.duplicateFanStatus === 1 ? count + 1 : count
      }, 0)

  emitter.emit(UPDATE_REPEAT_FANS_TAG, markedCount)
}

const resetCronyDetailState = ({useSessionFallback = true} = {}) => {
  const fallbackDetail = useSessionFallback ? buildFallbackCronyDetail() : null
  cronyInfo.value = fallbackDetail
  remark.value = fallbackDetail?.remark ?? null

  const fallbackDuplicateCustomers = Array.isArray(fallbackDetail?.duplicateCustomers)
      ? fallbackDetail.duplicateCustomers
      : []
  const fallbackMarkedCount = fallbackDuplicateCustomers.length > 0
      ? null
      : (fallbackDetail?.duplicateFanStatus === 1 ? 1 : 0)

  syncDuplicateCustomerState(fallbackDuplicateCustomers, {fallbackMarkedCount})
}

const applyCronyDetailState = (detail) => {
  if (!detail) {
    resetCronyDetailState()
    return
  }

  cronyInfo.value = detail
  remark.value = detail.remark
  syncDuplicateCustomerState(detail.duplicateCustomers || [])
}

const currentSessionCustomerInfo = computed(() => {
  const sessionKey = sessionStore.getSessionKey()
  if (!sessionKey || sessionStore.customerInfoSessionKey !== sessionKey) {
    return null
  }

  return sessionStore.customerInfo
})

const refreshLoading = ref(false)
const refreshLoadingRequestCount = ref(0)
const startRefreshLoading = () => {
  refreshLoadingRequestCount.value += 1
  refreshLoading.value = true
}

const finishRefreshLoading = () => {
  refreshLoadingRequestCount.value = Math.max(refreshLoadingRequestCount.value - 1, 0)
  refreshLoading.value = refreshLoadingRequestCount.value > 0
}

const showCustomerDetailSkeleton = computed(() => {
  return refreshLoading.value
})

const getCronyDetail = async ({force = false} = {}) => {
  const requestGuard = beginSessionRequest('cronyDetail')
  if (!requestGuard.hasSession) {
    resetCronyDetailState({useSessionFallback: false})
    sessionStore.setCustomerInfo(null)
    refreshLoadingRequestCount.value = 0
    refreshLoading.value = false
    return
  }

  startRefreshLoading()

  try {
    const detail = await loadCustomerDetail({force})

    if (!requestGuard.isCurrent()) {
      return
    }

    if (!detail) {
      sessionStore.setCustomerInfo(null)
      resetCronyDetailState({useSessionFallback: false})
      return
    }

    applyCronyDetailState(detail)
  } catch (e) {
    console.log(e)
    if (requestGuard.isCurrent()) {
      sessionStore.setCustomerInfo(null)
      resetCronyDetailState({useSessionFallback: false})
    }
  } finally {
    finishRefreshLoading()
  }
}

// 获取用户关联标签数据
const associatedTagList = ref([])
const getAssociatedUserTags = async () => {
  const requestGuard = beginSessionRequest('associatedTags')
  if (!requestGuard.hasSession) {
    associatedTagList.value = []
    tagIdList.value = []
    return
  }

  try {
    const res = await listUserTags({
      channelId: sessionStore.detailInfo?.channelId,
      channelUserId: sessionStore.detailInfo?.channelUserId
    })

    if (!requestGuard.isCurrent()) {
      return
    }

    if (res.status === 0) {
      associatedTagList.value = res.data

      tagIdList.value = associatedTagList.value.map(item => item.id)
    }
  } catch (e) {
    console.log(e)
  }
}

//修改备注
const editRef = ref()
const showUpdateMark = ref(false)
const remarkName = ref(null)
const handleShowUpdateMark = () => {
  remarkName.value = cronyInfo.value.remarkName
  showUpdateMark.value = true
  nextTick(() => {
    editRef.value.focus()
  })
}
// 输入框失焦
const handleInputBlur = async () => {
  if (remarkName.value === sessionStore.detailInfo.remarkName) {
    showUpdateMark.value = false;
    return false
  }

  const res = await updateCronyById({
    channelId: sessionStore.detailInfo?.channelId,
    channelUserId: sessionStore.detailInfo?.channelUserId,
    remarkName: remarkName.value.trim() || sessionStore.detailInfo.nickName
  })

  showUpdateMark.value = false;

  if (res.status === 0) {
    sessionStore.detailInfo.remarkName = remarkName.value;
    if (currentSessionCustomerInfo.value) {
      sessionStore.setCustomerInfo({
        ...currentSessionCustomerInfo.value,
        remarkName: remarkName.value,
      })
    }
  }
}

// 是否修改描述输入框
const remarkDisable = ref(true)
const remarkRef = ref()
const remark = ref(null)
const handleRemark = () => {
  remark.value = cronyInfo.value.remark
  remarkDisable.value = false
  nextTick(() => {
    remarkRef.value.focus()
  })
}
const handleBlurRemark = async () => {
  if (remark.value === cronyInfo.value.remark) {
    remarkDisable.value = true
    return false
  }
  const res = await updateCronyById({
    channelId: sessionStore.detailInfo?.channelId,
    channelUserId: sessionStore.detailInfo?.channelUserId,
    remark: remark.value.trim() || cronyInfo.value.remark
  })

  remarkDisable.value = true

  if (res.status === 0) {
    await getCronyDetail({force: true})
  }
}

// 置顶会话
const setTopLoading = ref(false)
const handleSetTopChange = async (val) => {
  setTopLoading.value = true
  try {
    const res = await setTop({
      fansIds: sessionStore.detailInfo?.id,
      settop: val !== 0,
    })
    if (res.status === 0) {
      setTopLoading.value = false
      ElMessage({
        message: val !== 0 ? '置顶成功' : '取消置顶',
        type: val !== 0 ? 'success' : 'info',
        duration: 3000
      })
      emitter.emit(UPDATE_CONTACT_INFO, {
        type: UPDATE_CONTACT_INFO_TYPES.SET_TOP,
        fansIds: sessionStore.detailInfo?.id,
        value: val !== 0,
      })

      sessionStore.getAllGroupList()
    }
  } catch (e) {
    setTopLoading.value = false
    console.log(e)
  } finally {
    setTopLoading.value = false
  }
}

// 收藏
const setCollectLoading = ref(false)
const handleSetCollectChange = async (val) => {
  setCollectLoading.value = true
  try {
    const res = await setCollect({
      fansIds: sessionStore.detailInfo?.id,
      collect: val !== 0,
    })
    if (res.status === 0) {
      setCollectLoading.value = false
      ElMessage({
        message: val !== 0 ? '已收藏成功' : '已取消收藏',
        type: val !== 0 ? 'success' : 'info',
        duration: 3000
      })
      emitter.emit(UPDATE_CONTACT_INFO, {
        type: UPDATE_CONTACT_INFO_TYPES.SET_COLLECT,
        fansIds: sessionStore.detailInfo?.id,
        value: val !== 0,
      })

      sessionStore.getAllGroupList()
    }
  } catch (e) {
    console.log(e)
  } finally {
    setCollectLoading.value = false
  }
}

// 消息免打扰
const setQuietLoading = ref(false)
const handleSetQuietChange = async (val) => {
  setQuietLoading.value = true
  try {
    const res = await setQuiet({
      fansIds: sessionStore.detailInfo?.id,
      quiet: val !== 0,
    })
    if (res.status === 0) {
      setQuietLoading.value = false
      ElMessage({
        message: val !== 0 ? '已打开消息免打扰' : '已关闭消息免打扰',
        type: val !== 0 ? 'success' : 'info',
        duration: 3000
      })
      emitter.emit(UPDATE_CONTACT_INFO, {
        type: UPDATE_CONTACT_INFO_TYPES.SET_QUIET,
        fansIds: sessionStore.detailInfo?.id,
        value: val !== 0,
      })

      sessionStore.getAllGroupList()
    }
  } catch (e) {
    console.log(e)
  }
}

// 无效会话
const setInvalidLoading = ref(false)
const handleSetInvalidChange = async (val) => {
  setInvalidLoading.value = true
  try {
    const res = await setInvalid({
      fansIds: sessionStore.detailInfo?.id,
      invalid: val !== 0,
    })
    if (res.status === 0) {
      setInvalidLoading.value = false
      ElMessage({
        message: val !== 0 ? '标记成功' : '已取消标记',
        type: val !== 0 ? 'success' : 'info',
        duration: 3000
      })
      emitter.emit(UPDATE_CONTACT_INFO, {
        type: UPDATE_CONTACT_INFO_TYPES.SET_INVALID,
        fansIds: sessionStore.detailInfo?.id,
        value: val !== 0,
      })

      sessionStore.getAllGroupList()
    }
  } catch (e) {
    setInvalidLoading.value = false
    console.log(e)
  } finally {
    setInvalidLoading.value = false
  }
}

// 设置标签
const tagIdList = ref([])
const setTagVisible = ref(false)
const setTag = () => {
  setTagVisible.value = true
}
const emitSetTagData = async (data) => {
  try {
    if (sessionStore.detailInfo?.owner === tenantAccountStore.userInfo?.id) {
      const res = await overrideUserTags({
        channelId: sessionStore.detailInfo?.channelId,
        channelUserId: sessionStore.detailInfo?.channelUserId,
        tagIds: data.tagIds
      })
      if (res.status === 0) {
        ElMessage.success('标签设置成功')
        emitter.emit(UPDATE_CONTACT_INFO, {type: UPDATE_CONTACT_INFO_TYPES.REFRESH})
        await getAssociatedUserTags()
      }
    } else {
      const dataObj = {
        userList: [{
          channelId: sessionStore.detailInfo?.channelId,
          channelUserId: sessionStore.detailInfo?.channelUserId,
        }],
        tagIds: data.tagIds
      }
      const res = await batchAddUserTags(dataObj)
      if (res.status === 0) {
        ElMessage.success('标签追加成功')
        emitter.emit(UPDATE_CONTACT_INFO, {type: UPDATE_CONTACT_INFO_TYPES.REFRESH})
        await getAssociatedUserTags()
      }
    }

  } catch (e) {
    console.log(e)
  }
}

// 关闭弹出框时重置tab
const handlePopoverHide = () => {
  activeName.value = 'all'
}

// 重复联系人标签页切换
const activeName = ref('all')
const handleTabClick = (tab) => {
  activeName.value = tab.paneName
}

// 把用户标记为重复联系人
const handleMarked = async (item) => {
  try {
    const res = await duplicateFansRelation({
      orgChannelId: sessionStore.detailInfo.channelId,
      orgChannelUserId: sessionStore.detailInfo.channelUserId,
      channelId: item.channelId,
      channelUserId: item.channelUserId,
      duplicateFanStatus: 1,
    })
    if (res.status === 0) {
      ElMessage.success('已把此用户标记为重复联系人')
      await getCronyDetail({force: true})
    }
  } catch (e) {
    console.log(e)
  }
}
// 取消重复联系人标记
const handleUnMarked = async (item) => {
  try {
    const res = await duplicateFansRelation({
      orgChannelId: sessionStore.detailInfo.channelId,
      orgChannelUserId: sessionStore.detailInfo.channelUserId,
      channelId: item.channelId,
      channelUserId: item.channelUserId,
      duplicateFanStatus: 0,
    })
    if (res.status === 0) {
      ElMessage.info('已取消重复联系人标记')
      await getCronyDetail({force: true})
    }
  } catch (e) {
    console.log(e)
  }
}

// 刷新用户头像和昵称
const loading = ref(false)
const refreshDetail = async () => {
  loading.value = true
  try {
    const res = await batchUpdateFansInfo({
      fans: [
        {
          channelId: sessionStore.detailInfo.channelId,
          channelUserId: sessionStore.detailInfo.channelUserId,
          fansType: sessionStore.detailInfo.fansType,
          fbPlatform: sessionStore.detailInfo.channelType,
        }
      ]
    })
    if (res.status === 0) {
      if (cronyInfo.value) {
        cronyInfo.value.avatar = res.data.avatar
        cronyInfo.value.nickName = res.data.nickName
      }

      if (sessionStore.detailInfo) {
        sessionStore.detailInfo.avatar = res.data.avatar
        sessionStore.detailInfo.nickName = res.data.nickName
      }

      if (currentSessionCustomerInfo.value) {
        sessionStore.setCustomerInfo({
          ...currentSessionCustomerInfo.value,
          avatar: res.data.avatar,
          nickName: res.data.nickName,
        })
      }

      emitter.emit(UPDATE_CONTACT_INFO, {
        type: UPDATE_CONTACT_INFO_TYPES.PROFILE,
        fansIds: sessionStore.detailInfo?.id,
        avatar: res.data.avatar,
        nickName: res.data.nickName,
      })

      ElMessage.success('头像和昵称已刷新')
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

// 服务记录
const recordVisible = ref(false)
const recordInfo = ref(null)
const handleRecord = () => {
  recordVisible.value = true

  recordInfo.value = sessionStore.detailInfo
}


// 监听联系人备注名称变化
watch(() => sessionStore.detailInfo?.remarkName, (newVal) => {
  if (!sessionStore.detailInfo || !cronyInfo.value) return;

  if (newVal) {
    cronyInfo.value.remarkName = newVal
  }
})

watch(currentSessionCustomerInfo, (detail) => {
  applyCronyDetailState(detail)
}, {immediate: true})

// 监听联系人切换
watch(() => sessionStore.detailInfo?.id, async (newVal) => {
  if (!newVal) {
    resetCronyDetailState({useSessionFallback: false})
    associatedTagList.value = []
    tagIdList.value = []
    return
  }

  resetCronyDetailState()
  associatedTagList.value = []
  tagIdList.value = []

  await Promise.allSettled([
    getCronyDetail(),
    getAssociatedUserTags(),
  ])
})

// 初始化
onMounted(() => {
  if (sessionStore.detailInfo?.id) {
    getCronyDetail()
    getAssociatedUserTags()
  }
})

defineExpose({
  getCronyDetail
})
</script>

<template>
  <div class="relative h-full min-h-0 overflow-hidden">
    <div ref="scrollWrapperRef" class="h-full min-h-0 overflow-hidden">
      <el-scrollbar :height="friendDetailScrollHeight">
        <div v-if="cronyInfo || showCustomerDetailSkeleton" class="h-full pb-4">
          <!--基本信息-->
          <div class="flex flex-col">
            <div class="text-sm px-2.5 h-8 leading-8 font-bold">基本信息</div>

            <el-skeleton :loading="showCustomerDetailSkeleton" animated>
              <template #template>
                <div class="px-2.5 py-2 flex items-center">
                  <div class="w-12 text-xs flex-shrink-0 whitespace-nowrap">昵称</div>
                  <div class="flex items-center flex-1 min-w-0 justify-end">
                    <el-skeleton-item variant="circle" style="width: 24px; height: 24px"/>
                    <el-skeleton-item variant="text" style="width: 120px; margin-left: 8px"/>
                    <el-skeleton-item variant="button" style="width: 18px; height: 18px; margin-left: 8px"/>
                  </div>
                </div>
                <div class="px-2.5 w-full flex items-center py-2 text-xs">
                  <div class="flex-1">备注</div>
                  <div class="w-48 flex items-center justify-end">
                    <el-skeleton-item variant="text" style="width: 140px"/>
                  </div>
                </div>
                <div class="w-full flex items-start px-2.5 py-2">
                  <div class="text-xs shrink-0 mr-4">标签</div>
                  <div class="w-full flex items-center gap-2">
                    <el-skeleton-item variant="text" style="width: 68px"/>
                    <el-skeleton-item variant="text" style="width: 54px"/>
                    <el-skeleton-item variant="text" style="width: 72px"/>
                  </div>
                </div>
                <div class="px-2.5 w-full flex items-center py-2 text-xs">
                  <div class="text-xs flex-1 shrink-0">重复联系人</div>
                  <div class="flex items-center justify-end">
                    <el-skeleton-item variant="text" style="width: 40px"/>
                  </div>
                </div>
                <div class="px-2.5 w-full flex items-center py-2 text-xs">
                  <div class="text-xs flex-1 shrink-0">社媒官方ID</div>
                  <div class="flex items-center justify-end">
                    <el-skeleton-item variant="text" style="width: 140px"/>
                  </div>
                </div>
                <div class="px-2.5 w-full flex items-center py-2 text-xs">
                  <div class="text-xs flex-1 shrink-0">所属客服</div>
                  <div class="flex items-center justify-end">
                    <el-skeleton-item variant="text" style="width: 140px"/>
                  </div>
                </div>
                <div class="flex flex-col px-2.5 py-2 text-xs">
                  <div class="flex items-center justify-between">
                    <div class="w-12">描述</div>
                    <el-skeleton-item variant="button" style="width: 18px; height: 18px"/>
                  </div>
                  <div class="w-full space-y-2 mt-2">
                    <el-skeleton-item variant="text" style="width: 100%"/>
                    <el-skeleton-item variant="text" style="width: 92%"/>
                    <el-skeleton-item variant="text" style="width: 84%"/>
                    <el-skeleton-item variant="text" style="width: 88%"/>
                    <el-skeleton-item variant="text" style="width: 70%"/>
                  </div>
                </div>
              </template>

              <template #default>
                <!--昵称-->
                <div class="px-2.5 py-2 flex items-center text-xs">
                  <div class="w-12 flex-shrink-0 whitespace-nowrap">昵称</div>
                  <div class="flex items-center flex-1 min-w-0 justify-end">
                    <div class="flex items-center w-5">
                      <el-image
                          :src="staticFileUrl+cronyInfo.avatar"
                          :preview-src-list="[staticFileUrl+cronyInfo.avatar]"
                          hide-on-click-modal
                          class="w-5 rounded-full"
                      >
                        <template #error>
                          <div class="">
                            <img alt="" class="rounded" src="@/assets/images/avatar.png"/>
                          </div>
                        </template>
                      </el-image>
                    </div>
                    <div class="max-w-48 min-w-0 flex justify-end px-1.5">
                      <el-tooltip
                          class="box-item"
                          effect="dark"
                          :content="cronyInfo.nickName"
                          placement="top"
                      >
                        <div class="truncate">{{ cronyInfo.nickName }}</div>
                      </el-tooltip>
                    </div>
                    <div class="flex justify-end">
                      <el-icon
                          size="14"
                          color="#5861FE"
                          :class="`cursor-pointer ${loading ? 'is-loading' : ''}`"
                          @click="refreshDetail"
                      >
                        <Refresh/>
                      </el-icon>
                    </div>
                  </div>
                </div>

                <!--备注-->
                <div class="px-2.5 w-full flex items-center py-2 text-xs">
                  <div class="flex-1">备注</div>
                  <div class="w-48 flex items-center justify-end">
                    <div v-if="!showUpdateMark" class="truncate mr-1">{{ cronyInfo.remarkName }}</div>
                    <div v-else class="">
                      <el-input size="small" ref="editRef" v-model="remarkName" :maxlength="20" @blur="handleInputBlur" @keyup.enter="handleInputBlur"/>
                    </div>
                    <el-icon v-if="!showUpdateMark" :size="14" class="cursor-pointer" color="#5861FE" @click="handleShowUpdateMark">
                      <Edit/>
                    </el-icon>
                  </div>
                </div>

                <!--标签-->
                <div class="w-full flex items-start px-2.5 py-2">
                  <div class="text-xs shrink-0 mr-4">标签</div>
                  <div class="w-full flex items-start">
                    <div class="flex flex-wrap gap-1 flex-1">
                      <el-tag
                          v-for="tag in associatedTagList"
                          :key="tag.id"
                          size="small"
                          color="#EBEBFF"
                          style="color: #5861FE;border: none;"
                          round
                      >
                        {{ tag.tagText }}
                      </el-tag>
                    </div>
                    <div class="flex items-center flex-shrink-0">
                      <span class="text-xs text-gray-400 cursor-pointer" @click="setTag">[设置标签]</span>
                    </div>
                  </div>
                </div>

                <!--重复联系人-->
                <div v-if="cronyInfo.duplicateCustomers.length > 0" class="px-2.5 w-full flex items-center text-xs">
                  <div class="flex-1">重复联系人</div>
                  <div class="flex items-center justify-end">
                    <el-popover
                        placement="bottom"
                        :width="280"
                        trigger="click"
                        @hide="handlePopoverHide"
                        popper-style="padding: 0px 10px;"
                    >
                      <template #reference>
                        <el-badge class="cursor-pointer" type="info" :value="cronyInfo?.duplicateCustomers?.length + 1" :offset="[0,10]" :show-zero="false"/>
                      </template>

                      <div class="">
                        <el-tabs v-model="activeName" stretch class="" @tab-click="handleTabClick">
                          <!--全部-->
                          <el-tab-pane name="all">
                            <template #label>
                              <div class="flex items-center">
                                <span class="text-xs">全部</span>
                              </div>
                            </template>
                            <el-scrollbar :height="300">
                              <!--当前-->
                              <div class="flex flex-col border-b">
                                <div class="flex items-center">
                                  <el-avatar size="small" :src="staticFileUrl+sessionStore.detailInfo?.avatar">
                                    <div class="w-6 h-6">
                                      <img src="@/assets/images/avatar.png" alt=""/>
                                    </div>
                                  </el-avatar>
                                  <span class="text-xs line-clamp-1 ml-1">{{ sessionStore.detailInfo?.remarkName || sessionStore.detailInfo?.nickName }}</span>
                                  <div class="text-primary text-xs ml-2">
                                    <span class="p-0.5 border border-primary rounded">当前</span>
                                  </div>
                                </div>
                                <div class="flex flex-col p-1">
                                  <div class="flex items-center">
                                    <div class="text-xs flex-shrink-0">接待账号：</div>
                                    <div class="text-xs line-clamp-1">{{ sessionStore.detailInfo?.channelName }}</div>
                                    <div class="flex-shrink-0 ml-2">
                                      <img v-if="sessionStore.detailInfo?.channelType === 'messenger'" class="w-4 h-4 rounded" src="@/assets/images/messenger.png" alt=""/>
                                      <img v-else-if="sessionStore.detailInfo?.channelType === 'instagram'" class="w-4 h-4" src="@/assets/images/instagram.png" alt=""/>
                                    </div>
                                  </div>
                                  <div class="flex items-center mt-1">
                                    <div class="text-xs flex-shrink-0">客服：</div>
                                    <div class="text-xs line-clamp-1">{{ tenantAccountStore.userInfo?.employeeName }}</div>
                                  </div>
                                  <div class="flex items-center mt-1">
                                    <div class="text-xs flex-shrink-0">创建时间：</div>
                                    <div class="text-xs line-clamp-1">{{ sessionStore.detailInfo?.createTime }}</div>
                                  </div>
                                </div>
                              </div>

                              <template v-if="allCronyList.length > 0">
                                <div v-for="item in allCronyList" :key="item.cusId" class="flex flex-col border-b p-1">
                                  <div class="flex items-center">
                                    <div class="flex items-center flex-1">
                                      <el-avatar size="small" :src="staticFileUrl+item.avatar">
                                        <div class="w-6 h-6">
                                          <img src="@/assets/images/avatar.png" alt=""/>
                                        </div>
                                      </el-avatar>
                                      <span class="text-xs line-clamp-1 ml-1">{{ item.remarkName || item.nickName }}</span>
                                      <div v-if="item.duplicateFanStatus === 1" class="text-stone-500 text-xs ml-2">
                                        <span class="p-0.5 border border-stone-500 rounded">重粉</span>
                                      </div>
                                    </div>
                                    <div class="ml-2 flex-shrink-0 cursor-pointer">
                                      <img v-if="item.duplicateFanStatus === 1" class="w-5" src="@/assets/images/link.png" alt="" @click="handleUnMarked(item)"/>
                                      <img v-else class="w-5" src="@/assets/images/unlink.png" alt="" @click="handleMarked(item)"/>
                                    </div>
                                  </div>
                                  <div class="flex flex-col p-1">
                                    <div class="flex items-center">
                                      <div class="text-xs flex-shrink-0">接待账号：</div>
                                      <div class="text-xs line-clamp-1">{{ item.channelName || '暂无' }}</div>
                                      <div class="flex-shrink-0 ml-2">
                                        <img v-if="sessionStore.detailInfo?.channelType === 'messenger'" class="w-4 h-4 rounded" src="@/assets/images/messenger.png" alt=""/>
                                        <img v-else-if="sessionStore.detailInfo?.channelType === 'instagram'" class="w-4 h-4" src="@/assets/images/instagram.png" alt=""/>
                                      </div>
                                    </div>
                                    <div class="flex items-center mt-1">
                                      <div class="text-xs flex-shrink-0">客服：</div>
                                      <div class="text-xs line-clamp-1">{{ item.employeeName || '暂无' }}</div>
                                    </div>
                                    <div class="flex items-center mt-1">
                                      <div class="text-xs flex-shrink-0">创建时间：</div>
                                      <div class="text-xs line-clamp-1">{{ item.createTime || '暂无' }}</div>
                                    </div>
                                  </div>
                                </div>
                              </template>
                            </el-scrollbar>

                          </el-tab-pane>
                          <!--未标记-->
                          <el-tab-pane name="unmarked">
                            <template #label>
                              <div class="flex items-center">
                                <span class="text-xs">未标记</span>
                                <el-tooltip
                                    class="box-item"
                                    effect="dark"
                                    placement="top"
                                >
                                  <el-icon class="ml-1 mb-0.5" :size="12" color="#5861FE">
                                    <InfoFilled/>
                                  </el-icon>
                                  <template #content>
                                    <div class="w-36 text-justify">
                                      系统会根据“昵称+头像”进行重粉匹配，标记后将展示“重粉” 提醒。（当前已开启进粉自动标记）
                                    </div>
                                  </template>
                                </el-tooltip>
                              </div>
                            </template>
                            <el-scrollbar :height="300">
                              <template v-if="unmarkedCronyList.length > 0">
                                <div v-for="item in unmarkedCronyList" :key="item.cusId" class="flex flex-col border-b p-1">
                                  <div class="flex items-center">
                                    <div class="flex items-center flex-1">
                                      <el-avatar size="small" :src="staticFileUrl+item.avatar">
                                        <div class="w-6 h-6">
                                          <img src="@/assets/images/avatar.png" alt=""/>
                                        </div>
                                      </el-avatar>
                                      <span class="text-xs line-clamp-1 ml-1">{{ item.remarkName || item.nickName }}</span>
                                      <div v-if="item.duplicateFanStatus === 1" class="text-stone-500 text-xs ml-2">
                                        <span class="p-0.5 border border-stone-500 rounded">重粉</span>
                                      </div>
                                    </div>
                                    <div class="ml-2 flex-shrink-0 cursor-pointer">
                                      <img v-if="item.duplicateFanStatus === 1" class="w-5" src="@/assets/images/link.png" alt="" @click="handleUnMarked(item)"/>
                                      <img v-else class="w-5" src="@/assets/images/unlink.png" alt="" @click="handleMarked(item)"/>
                                    </div>
                                  </div>
                                  <div class="flex flex-col p-1">
                                    <div class="flex items-center">
                                      <div class="text-xs flex-shrink-0">接待账号：</div>
                                      <div class="text-xs line-clamp-1">{{ item.channelName || '暂无' }}</div>
                                      <div class="flex-shrink-0 ml-2">
                                        <img v-if="sessionStore.detailInfo?.channelType === 'messenger'" class="w-4 h-4 rounded" src="@/assets/images/messenger.png" alt=""/>
                                        <img v-else-if="sessionStore.detailInfo?.channelType === 'instagram'" class="w-4 h-4" src="@/assets/images/instagram.png" alt=""/>
                                      </div>
                                    </div>
                                    <div class="flex items-center mt-1">
                                      <div class="text-xs flex-shrink-0">客服：</div>
                                      <div class="text-xs line-clamp-1">{{ item.employeeName || '暂无' }}</div>
                                    </div>
                                    <div class="flex items-center mt-1">
                                      <div class="text-xs flex-shrink-0">创建时间：</div>
                                      <div class="text-xs line-clamp-1">{{ item.createTime || '暂无' }}</div>
                                    </div>
                                  </div>
                                </div>
                              </template>
                              <template v-else>
                                <el-empty description="暂无数据" :image-size="100"/>
                              </template>
                            </el-scrollbar>
                          </el-tab-pane>
                          <!--已标记-->
                          <el-tab-pane name="marked">
                            <template #label>
                              <div class="flex items-center">
                                <span class="text-xs">已标记</span>
                              </div>
                            </template>
                            <el-scrollbar :height="300">
                              <template v-if="markedCronyList.length > 0">
                                <div v-for="item in markedCronyList" :key="item.cusId" class="flex flex-col border-b p-1">
                                  <div class="flex items-center">
                                    <div class="flex items-center flex-1">
                                      <el-avatar size="small" :src="staticFileUrl+item.avatar">
                                        <div class="w-6 h-6">
                                          <img src="@/assets/images/avatar.png" alt=""/>
                                        </div>
                                      </el-avatar>
                                      <span class="text-xs line-clamp-1 ml-1">{{ item.remarkName || item.nickName }}</span>
                                      <div v-if="item.duplicateFanStatus === 1" class="text-stone-500 text-xs ml-2">
                                        <span class="p-0.5 border border-stone-500 rounded">重粉</span>
                                      </div>
                                    </div>
                                    <div class="ml-2 flex-shrink-0 cursor-pointer">
                                      <img v-if="item.duplicateFanStatus === 1" class="w-5" src="@/assets/images/link.png" alt="" @click="handleUnMarked(item)"/>
                                      <img v-else class="w-5" src="@/assets/images/unlink.png" alt="" @click="handleMarked(item)"/>
                                    </div>
                                  </div>
                                  <div class="flex flex-col p-1">
                                    <div class="flex items-center">
                                      <div class="text-xs flex-shrink-0">接待账号：</div>
                                      <div class="text-xs line-clamp-1">{{ item.channelName || '暂无' }}</div>
                                      <div class="flex-shrink-0 ml-2">
                                        <img v-if="sessionStore.detailInfo?.channelType === 'messenger'" class="w-4 h-4 rounded" src="@/assets/images/messenger.png" alt=""/>
                                        <img v-else-if="sessionStore.detailInfo?.channelType === 'instagram'" class="w-4 h-4" src="@/assets/images/instagram.png" alt=""/>
                                      </div>
                                    </div>
                                    <div class="flex items-center mt-1">
                                      <div class="text-xs flex-shrink-0">客服：</div>
                                      <div class="text-xs line-clamp-1">{{ item.employeeName || '暂无' }}</div>
                                    </div>
                                    <div class="flex items-center mt-1">
                                      <div class="text-xs flex-shrink-0">创建时间：</div>
                                      <div class="text-xs line-clamp-1">{{ item.createTime || '暂无' }}</div>
                                    </div>
                                  </div>
                                </div>
                              </template>
                              <template v-else>
                                <el-empty description="暂无数据" :image-size="100"/>
                              </template>
                            </el-scrollbar>
                          </el-tab-pane>
                        </el-tabs>
                      </div>
                    </el-popover>
                  </div>
                </div>

                <!--社媒官方ID-->
                <div class="px-2.5 w-full flex items-center py-2 text-xs">
                  <div class="flex-1 shrink-0">社媒官方ID</div>
                  <div class="max-w-40 flex items-center justify-end">
                    <p class="truncate pl-1.5">{{ cronyInfo.channelUserId }}</p>
                  </div>
                </div>

                <!--所属客服-->
                <div class="px-2.5 w-full flex items-center py-2 text-xs">
                  <div class="flex-1">所属客服</div>
                  <div class="w-48 flex items-center justify-end">
                    <p class="truncate mr-1">
                      <span>{{ sessionStore.detailInfo?.employeeName }}</span>
                      <span v-if="sessionStore.detailInfo?.owner === tenantAccountStore.userInfo?.id">（我）</span>
                    </p>
                    <el-icon :size="14" class="cursor-pointer" color="#5861FE" @click="handleRecord">
                      <Tickets/>
                    </el-icon>
                  </div>
                </div>

                <!--描述-->
                <div class="flex flex-col">
                  <div class="px-2.5 w-full flex flex-col items-start py-2 text-xs">
                    <div class="w-full flex items-center justify-between">
                      <div class="w-12">描述</div>
                      <div class="flex items-center justify-end">
                        <el-icon v-if="!showUpdateMark && remarkDisable" class="cursor-pointer" :size="14" color="#5861FE" @click="handleRemark">
                          <Edit/>
                        </el-icon>

                        <svg-icon v-if="!remarkDisable" class="cursor-pointer" size="14" icon-class="save" color="#5861FE" @click="handleBlurRemark"/>
                      </div>
                    </div>
                    <div class="w-full flex mt-2">
                      <div class="w-full">
                        <el-input style="width: 100%;" ref="remarkRef" :disabled="remarkDisable" type="textarea" v-model="remark" :rows="5" placeholder="请输入备注" resize="none" :maxlength="100" @blur="handleBlurRemark"/>
                      </div>
                    </div>
                  </div>
                </div>
              </template>
            </el-skeleton>
          </div>

          <!--社媒账号-->
          <div class="flex flex-col mt-2">
            <div class="text-sm px-2.5 h-8 leading-8 font-bold">社媒账号</div>

            <el-skeleton :loading="showCustomerDetailSkeleton" animated>
              <template #template>
                <div class="px-2.5 py-3">
                  <div class="flex relative items-center">
                    <div class="w-10 h-10">
                      <el-skeleton-item variant="circle" style="width: 40px; height: 40px"/>
                    </div>
                    <div class="w-full ml-2 space-y-2">
                      <div class="flex items-center justify-between">
                        <el-skeleton-item variant="text" style="width: 140px"/>
                        <el-skeleton-item variant="button" style="width: 64px; height: 20px"/>
                      </div>
                      <el-skeleton-item variant="text" style="width: 96px"/>
                    </div>
                  </div>
                </div>
              </template>

              <template #default>
                <div class="px-2.5 py-3">
                  <div class="flex relative rounded-lg border border-[#E4E0FF] bg-[#f5f4fe] px-3 py-3">
                    <div class="relative w-10 h-10 rounded-full">
                      <el-image
                          :src="staticFileUrl+cronyInfo.channelAvatar"
                          :preview-src-list="[staticFileUrl+cronyInfo.channelAvatar]"
                          hide-on-click-modal
                          alt=""
                          class="w-10 h-10 rounded-full">
                        <template #error>
                          <div class="image-slot">
                            <img alt="" class="w-10 h-10 rounded-full" src="@/assets/images/avatar.png"/>
                          </div>
                        </template>
                      </el-image>

                      <div class="absolute bottom-0 right-0">
                        <img v-if="cronyInfo.channelType === 'messenger'" class="w-4 h-4 rounded" src="@/assets/images/messenger.png" alt=""/>
                        <img v-else-if="cronyInfo.channelType === 'instagram'" class="w-4 h-4" src="@/assets/images/instagram.png" alt=""/>
                      </div>
                    </div>
                    <div class="w-full ml-2">
                      <div class="flex items-center">
                        <div class="flex items-center mx-1 flex-1">
                          <el-tooltip
                              class="box-item"
                              effect="dark"
                              :content="cronyInfo.channelName"
                              placement="top"
                          >
                            <span class="line-clamp-1 break-all text-sm">{{ cronyInfo.channelName || '-' }}</span>
                          </el-tooltip>
                        </div>
                      </div>
                      <div class="flex items-center my-1">
                        <div class="flex-1 line-clamp-1 break-all mx-1 text-xs text-gray-400">
                          <span v-if="cronyInfo.channelType === 'messenger'">Facebook私信</span>
                          <span v-if="cronyInfo.channelType === 'instagram'">Instagram私信</span>
                        </div>
                      </div>
                    </div>
                    <div class="text-xs flex-shrink-0 flex items-center">
                      <el-tag v-if="cronyInfo.oauthStatus === 1" class="mr-1" effect="dark" type="success" size="small" round>授权有效</el-tag>
                      <el-tag v-else class="mr-1" effect="dark" type="info" size="small" round>授权无效</el-tag>
                    </div>
                  </div>
                </div>
              </template>
            </el-skeleton>
          </div>

          <!--会话信息-->
          <div v-if="sessionStore.detailInfo" class="flex flex-col">
            <div class="text-sm px-2.5 h-8 leading-8 font-bold">会话信息</div>

            <el-skeleton :loading="showCustomerDetailSkeleton" animated>
              <template #template>
                <div class="px-2.5 space-y-3">
                  <div v-for="item in 4" :key="item" class="flex items-center justify-between py-1">
                    <el-skeleton-item variant="text" style="width: 64px"/>
                    <el-skeleton-item variant="button" style="width: 46px; height: 22px"/>
                  </div>
                </div>
              </template>

              <template #default>
                <div class="px-2.5 space-y-3">
                  <div class="flex items-center justify-between">
                    <div class="text-xs pr-2">置顶会话</div>
                    <el-switch
                        v-model="sessionStore.detailInfo.settop"
                        :loading="setTopLoading"
                        :active-value="1"
                        :inactive-value="0"
                        active-text="开启"
                        inactive-text="关闭"
                        inline-prompt
                        style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                        @click="handleSetTopChange(sessionStore.detailInfo.settop)"
                    />
                  </div>

                  <div class="flex items-center justify-between">
                    <div class="text-xs pr-2">收藏</div>
                    <el-switch
                        v-model="sessionStore.detailInfo.setcollect"
                        :loading="setCollectLoading"
                        :active-value="1"
                        :inactive-value="0"
                        active-text="开启"
                        inactive-text="关闭"
                        inline-prompt
                        style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                        @click="handleSetCollectChange(sessionStore.detailInfo.setcollect)"
                    />
                  </div>

                  <div class="flex items-center justify-between">
                    <div class="text-xs pr-2">消息免打扰</div>
                    <el-switch
                        v-model="sessionStore.detailInfo.setquiet"
                        :loading="setQuietLoading"
                        :active-value="1"
                        :inactive-value="0"
                        active-text="开启"
                        inactive-text="关闭"
                        inline-prompt
                        style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                        @click="handleSetQuietChange(sessionStore.detailInfo.setquiet)"
                    />
                  </div>

                  <div class="flex items-center justify-between">
                    <div class="text-xs pr-2">无效会话</div>
                    <el-switch
                        v-model="sessionStore.detailInfo.setinvalid"
                        :loading="setInvalidLoading"
                        :active-value="1"
                        :inactive-value="0"
                        active-text="开启"
                        inactive-text="关闭"
                        inline-prompt
                        style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                        @click="handleSetInvalidChange(sessionStore.detailInfo.setinvalid)"
                    />
                  </div>
                </div>
              </template>
            </el-skeleton>
          </div>
        </div>
        <el-empty v-else description="暂无数据"/>
      </el-scrollbar>
    </div>

    <SetTagDialog
        :check-tag-ids="tagIdList"
        :set-tag-visible="setTagVisible"
        @setTagData="emitSetTagData"
        @update:set-tag-visible="setTagVisible=$event"
    />

    <ServiceRecordDialog
        :record-visible="recordVisible"
        :record-data="recordInfo"
        @update:recordVisible="recordVisible = $event"
    />
  </div>
</template>

<style scoped lang="scss">
:deep(.el-badge) {
  --el-badge-radius: 4px;
  --el-badge-font-size: 12px;
  --el-badge-padding: 4px;
  --el-badge-size: 20px;
}
</style>
