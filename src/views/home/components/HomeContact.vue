<script setup>
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {useContactScrollRestore} from "@/views/home/hooks/useContactScrollRestore.js";
import {MAX_PARAM_BATCH_SELECTION_COUNT, useBatchSessionSelection} from "@/views/home/hooks/useBatchSessionSelection.js";
import {useHomeContactSessionList} from "@/views/home/hooks/useHomeContactSessionList.js";
import {useHomeContactSessionActions} from "@/views/home/hooks/useHomeContactSessionActions.js";
import {useHomeContactRealtimeSync} from "@/views/home/hooks/useHomeContactRealtimeSync.js";
import {useHomeContactCustomerServiceFilter} from "@/views/home/hooks/useHomeContactCustomerServiceFilter.js";
import {useHomeContactSessionFilter} from "@/views/home/hooks/useHomeContactSessionFilter.js";
import SettingGroupDialog from "@/views/home/dialog/SettingGroupDialog.vue";
import AssignSessionDialog from "@/views/home/dialog/AssignSessionDialog.vue";
import BatchSettingGroupDialog from "@/views/home/dialog/BatchSettingGroupDialog.vue";
import SessionContactListPane from "@/views/home/components/contact/SessionContactListPane.vue";
import ContactContextMenu from "@/views/home/components/contact/ContactContextMenu.vue";
import BatchActionBar from "@/views/home/components/contact/BatchActionBar.vue";
import SessionFilterPopover from "@/views/home/components/contact/filter/SessionFilterPopover.vue";
import CustomerServiceFilterPopover from "@/views/home/components/contact/filter/CustomerServiceFilterPopover.vue";
import SessionSettingDialog from "@/views/home/dialog/SessionSettingDialog.vue";
import {ElMessage, ElMessageBox} from "element-plus";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {resetReadAllCrony} from "@/api/fans.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useUserConfigStore} from "@/store/modules/useUserConfigStore.js";
import {useRemindVoice} from "@/hooks/useRemindVoice.js";
import {useSpecialUserMode} from "@/hooks/useSpecialUserMode.js";
import SetTagDialog from "@/views/home/dialog/SetTagDialog.vue";
import {Finished, Search} from "@element-plus/icons-vue";

const tenantAccountStore = useTenantAccountStore()
const userConfigStore = useUserConfigStore()
const sessionStore = useSessionStore();
const {playRemindVoice} = useRemindVoice();
const {tableHeight} = useTableHeight();
const pageControlsRef = ref()
const tabsWrapperRef = ref()
const {availableHeight: contactPaneHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tabsWrapperRef,
  observeRefs: [pageControlsRef],
  minHeight: 180,
  offset: 50,
})
const isSpecialUserMode = useSpecialUserMode(tenantAccountStore)
const contactListPaneRef = ref()
const contextMenuRef = ref()
const selectedMenu = ref(null)
const sessionSettingVisible = ref(false)
const {markScrollForRestore: markContactScrollForRestore, restoreScrollIfNeeded: restoreContactScrollIfNeeded} = useContactScrollRestore(contactListPaneRef)


// 切换好友类型
const friendType = ref('latest') // 默认显示最近联系人
const handleFriendTypeClick = (tab) => {
  if (batchOperationVisile.value) {
    handleCloseBatchOperation()
  }

  if (tab.paneName === 'latest') {
    replystatus.value = null
  } else if (tab.paneName === 'unread') {
    replystatus.value = 2
  } else if (tab.paneName === 'unreply') {
    replystatus.value = 3
  }

  if (friendType.value !== tab.paneName) {
    friendType.value = tab.paneName
    cronySessionList.value = []
    getCronyList()
  }
}

// 获取会话联系人
const {
  replystatus,
  keyTxt,
  tagIds,
  createTime,
  createTimeEnd,
  lastChatTime,
  lastChatTimeEnd,
  current,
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
} = useHomeContactSessionList({
  sessionStore,
  selectedMenu,
  restoreContactScrollIfNeeded,
})

// 搜索联系人
const handleSearchKeyTxt = (val) => {
  keyTxt.value = val
  getCronyList()
}

const handleOpenSessionSetting = () => {
  sessionSettingVisible.value = true
}

// 切换会话联系人
const handleContact = (item) => {
  if (item.unreadQty > 0) {
    const delta = item.unreadQty
    sessionStore.allGroupList.all.unreadQty -= delta
    item.unreadQty = 0
  }

  sessionStore.setDetailInfo(item)
  sessionStore.isEditNickName = false
}

// 上拉加载更多
const handleScrollEnd = (direction) => {
  if (direction !== 'bottom') {
    return
  }

  if (cronyLoading.value) {
    return
  }

  if (pages.value <= 1 || current.value >= pages.value) {
    return
  }

  getCronyList(true)
}

const {
  channelLoading,
  dateCreateTimeRange,
  dateLastChatTimeRange,
  filterTabActive,
  popoverVisible,
  setTagVisible,
  labelList,
  filterIconColor,
  fbAndInsAccountList,
  selectedAccountIds,
  channelName,
  channelList,
  selectedChannelIds,
  checkAllChannels,
  isIndeterminateChannels,
  getAllChannelAccountCount,
  getChannelList,
  toggleAccount,
  handleRestFilter,
  handleCreateTimeDateChange,
  handleLastChatTimeDateChange,
  handleTagClose,
  setTag,
  handleSetTagVisibleChange,
  emitSetTagData,
  handleCheckAllChannelsChange,
  handleChannelGroupChange,
  handleFilter,
} = useHomeContactSessionFilter({
  sessionStore,
  getCronyList,
  tagIds,
  createTime,
  createTimeEnd,
  lastChatTime,
  lastChatTimeEnd,
  _selectedChannelTypeFansList,
  _selectedChannelIds,
  _selectedAccountIds,
})

// 右键菜单
const menuVisible = ref(false)
const menuLeft = ref(0)
const menuTop = ref(0)
const openMenu = (item, e) => {
  menuLeft.value = e.clientX
  menuTop.value = e.clientY
  selectedMenu.value = item
  menuVisible.value = true
  nextTick(() => {
    const height = contextMenuRef.value?.getHeight?.()
    if (!height) return
    if (menuTop.value + height > window.innerHeight) {
      menuTop.value = e.clientY - height
    }

    if (menuTop.value < 0) {
      menuTop.value = 0
    }
  })
}
const closeMenu = () => {
  menuVisible.value = false
}
// 隐藏菜单
const handleClickOutside = (e) => {
  if (menuVisible.value && contextMenuRef.value && !contextMenuRef.value.containsTarget(e.target)) {
    closeMenu()
  }
}

// 判断批量操作时是否有选中项
const isBatchSelectionEmpty = (maxCount = null) => {
  if (batchOperationVisile.value) {
    if (selectedCount.value === 0) {
      ElMessage.error('请至少选择一项')
      return true
    } else if (maxCount != null && selectedCount.value > maxCount) {
      ElMessage.error(`当前操作最多支持${maxCount}项，请减少选择项后重试`)
      return true
    }
    return false
  }

  return false
}

// 设置会话分组
const batchSettingGroupVisible = ref(false)
const settingGroupVisible = ref(false)
const handleSetGroup = () => {
  if (batchOperationVisile.value && !canShowBatchSetGroup.value) return
  closeMenu()
  if (isBatchSelectionEmpty(MAX_PARAM_BATCH_SELECTION_COUNT)) return
  prepareDialogCheckedList()
  settingGroupVisible.value = true
}

// 会话转移
const assignSessionVisible = ref(false)
const handleAssignSession = () => {
  closeMenu()
  if (isBatchSelectionEmpty(MAX_PARAM_BATCH_SELECTION_COUNT)) return
  prepareDialogCheckedList()
  assignSessionVisible.value = true
}

const activeSessionList = computed(() => cronySessionList.value)
const {
  batchOperationVisile,
  dialogCheckedList,
  selectedCount,
  canShowBatchSetGroup,
  checkAll,
  isIndeterminate,
  isBatchActionOverLimit,
  isBatchActionDisabled,
  spacerHeight,
  isSessionChecked,
  getSelectedFanIds,
  prepareDialogCheckedList,
  handleCheckAllChange,
  handleSessionCheckChange,
  closeBatchOperationWithoutReload,
} = useBatchSessionSelection({
  activeSessionList,
  getCurrentUserId: () => tenantAccountStore.userInfo?.id,
})

const handleBatchSet = () => {
  closeMenu()
  batchOperationVisile.value = true
}

const getActionFansIds = () => {
  return batchOperationVisile.value ? getSelectedFanIds() : selectedMenu.value?.id
}
const handleBatchActionTriggerClick = () => {
  if (isBatchActionDisabled.value || isBatchActionOverLimit.value) {
    isBatchSelectionEmpty(MAX_PARAM_BATCH_SELECTION_COUNT)
  }
}

const handleCloseBatchOperation = () => {
  closeBatchOperationWithoutReload()

  if (keyTxt.value) {
    keyTxt.value = ''
    getCronyList()
  }
}

const {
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
} = useHomeContactSessionActions({
  maxBatchCount: MAX_PARAM_BATCH_SELECTION_COUNT,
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
})

// 清除未读消息
const handleClearUnread = () => {
  ElMessageBox.confirm('是否确认批量消除未读信息？', '提示', {
    title: '温馨提示',
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  }).then(async () => {
    const res = await resetReadAllCrony({groupId: sessionStore?.selectedGroupId})
    if (res.status === 0) {
      getCronyList(false, {keepList: true})
      sessionStore.getAllGroupList()
    }
  }).catch(() => {
  })
}

const refreshData = () => {
  markContactScrollForRestore()
  getCronyList(false, {keepList: true})
  sessionStore.getAllGroupList()
  handleCloseBatchOperation()
}

const {
  groupList,
  loading,
  csDataList,
  popoverVisible2,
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
} = useHomeContactCustomerServiceFilter({
  sessionStore,
  tenantAccountStore,
  refreshData,
})

useHomeContactRealtimeSync({
  sessionStore,
  cronySessionList,
  getCronyList,
  sortByTopAndTime,
  formatLastTime,
  updateLocalTopState,
  updateLocalCollectState,
  updateLocalQuietState,
  updateLocalInvalidState,
  updateLocalContactProfileState,
  playRemindVoice,
  markContactScrollForRestore,
  handleCloseBatchOperation,
})

watch(batchOperationVisile, visible => {
  document.body.style.overflowY = visible ? 'hidden' : ''
})


onMounted(async () => {
  await userConfigStore.fetchSessionListDisplaySettings()
  getCronyList();

  await getAllChannelAccountCount()

  document.addEventListener('click', handleClickOutside);
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<template>
  <div class="flex h-full min-h-0 w-[320px] flex-col overflow-hidden">
    <div ref="pageControlsRef" class="search-wrapper shrink-0 border-b border-[#ebeef5] bg-white">
      <div class="contact-toolbar mx-3 min-h-12 flex items-center gap-2">
        <!--搜索昵称input-->
        <el-input v-model="keyTxt" placeholder="请输入昵称/备注搜索" :prefix-icon="Search" clearable @input="handleSearchKeyTxt"/>

        <!--筛选会话popover-->
        <SessionFilterPopover
            :loading="channelLoading"
            :visible="popoverVisible"
            :filter-tab-active="filterTabActive"
            :filter-icon-color="filterIconColor"
            :selected-channel-ids-applied="_selectedChannelIds"
            :selected-account-ids-applied="_selectedAccountIds"
            :fb-and-ins-account-list="fbAndInsAccountList"
            :selected-account-ids="selectedAccountIds"
            :channel-name="channelName"
            :check-all-channels="checkAllChannels"
            :is-indeterminate-channels="isIndeterminateChannels"
            :channel-list="channelList"
            :selected-channel-ids="selectedChannelIds"
            :label-list="labelList"
            :date-create-time-range="dateCreateTimeRange"
            :date-last-chat-time-range="dateLastChatTimeRange"
            @update:visible="popoverVisible = $event"
            @update:filter-tab-active="filterTabActive = $event"
            @update:channel-name="channelName = $event"
            @update:check-all-channels="checkAllChannels = $event"
            @update:selected-channel-ids="selectedChannelIds = $event"
            @update:date-create-time-range="dateCreateTimeRange = $event"
            @update:date-last-chat-time-range="dateLastChatTimeRange = $event"
            @toggle-account="toggleAccount"
            @channel-name-input="getChannelList"
            @check-all-channels-change="handleCheckAllChannelsChange"
            @channel-group-change="handleChannelGroupChange"
            @open-tag-dialog="setTag"
            @remove-tag="handleTagClose"
            @create-time-change="handleCreateTimeDateChange"
            @last-chat-time-change="handleLastChatTimeDateChange"
            @reset="handleRestFilter"
            @confirm="handleFilter"
        />

        <!--设置-->
        <div class="session-setting-trigger" @click="handleOpenSessionSetting">
          <svg-icon icon-class="setting" color="currentColor" size="18px"/>
        </div>
      </div>
    </div>

    <div ref="tabsWrapperRef" class="relative flex-1 min-h-0 overflow-hidden bg-[#FCFCFD]">
      <el-tabs v-model="friendType" class="contact-tabs flex h-full min-h-0 flex-col" @tab-click="handleFriendTypeClick">
        <!--全部-->
        <el-tab-pane name="latest" style="position: relative;height: 100%">
          <template #label>
            <div class="flex items-center">
              <!--展示文字-->
              <span class="">{{ latestTabLabel }}</span>
              <CustomerServiceFilterPopover
                  :visible="popoverVisible2"
                  :perm-proxy-user="tenantAccountStore.userInfo?.permProxyUser"
                  :group-id="queryForm.groupId"
                  :employee-name="queryForm.employeeName"
                  :group-list="groupList"
                  :loading="loading"
                  :cs-data-list="csDataList"
                  :current-user-id="tenantAccountStore.userInfo?.id"
                  :is-all-customer-service-active="isAllCustomerServiceActive"
                  :is-customer-service-selected="isCustomerServiceSelected"
                  :selected-customer-service-count="selectedCustomerServiceCount"
                  @update:visible="popoverVisible2 = $event"
                  @update:group-id="queryForm.groupId = $event"
                  @update:employee-name="queryForm.employeeName = $event"
                  @show="showCustomerServicePopover"
                  @hide="hideCustomerServicePopover"
                  @search="getSubAccountDataList"
                  @toggle-all="toggleAllCustomerService"
                  @toggle-item="toggleCustomerService"
                  @reset="handleResetCustomerServiceFilter"
                  @confirm="handleCustomerServiceFilter"
              />
            </div>
          </template>
          <SessionContactListPane
              v-if="friendType === 'latest'"
              ref="contactListPaneRef"
              :sessions="cronySessionList"
              :detail-id="sessionStore.detailInfo?.id"
              :batch-operation-visible="batchOperationVisile"
              :is-session-checked="isSessionChecked"
              :height="contactPaneHeight"
              :loading="cronyLoading"
              :loading-more="isLoadingMore"
              :has-more="current < pages"
              :is-english="isSpecialUserMode"
              :spacer-height="spacerHeight"
              @contact="handleContact"
              @open-menu="openMenu"
              @session-check-change="handleSessionCheckChange"
              @scroll-end="handleScrollEnd"
          />
        </el-tab-pane>
        <!--未读-->
        <el-tab-pane :label="isSpecialUserMode ? 'Unread' : '未读'" name="unread" style="height: 100%">
          <SessionContactListPane
              v-if="friendType === 'unread'"
              ref="contactListPaneRef"
              :sessions="cronySessionList"
              :detail-id="sessionStore.detailInfo?.id"
              :batch-operation-visible="batchOperationVisile"
              :is-session-checked="isSessionChecked"
              :height="contactPaneHeight"
              :loading="cronyLoading"
              :loading-more="isLoadingMore"
              :has-more="current < pages"
              :is-english="isSpecialUserMode"
              :spacer-height="spacerHeight"
              @contact="handleContact"
              @open-menu="openMenu"
              @session-check-change="handleSessionCheckChange"
              @scroll-end="handleScrollEnd"
          />
        </el-tab-pane>
        <!--未回-->
        <el-tab-pane :label="isSpecialUserMode ? 'Unreply' : '未回'" name="unreply" style="height: 100%">
          <SessionContactListPane
              v-if="friendType === 'unreply'"
              ref="contactListPaneRef"
              :sessions="cronySessionList"
              :detail-id="sessionStore.detailInfo?.id"
              :batch-operation-visible="batchOperationVisile"
              :is-session-checked="isSessionChecked"
              :height="contactPaneHeight"
              :loading="cronyLoading"
              :loading-more="isLoadingMore"
              :has-more="current < pages"
              :is-english="isSpecialUserMode"
              :spacer-height="spacerHeight"
              @contact="handleContact"
              @open-menu="openMenu"
              @session-check-change="handleSessionCheckChange"
              @scroll-end="handleScrollEnd"
          />
        </el-tab-pane>
      </el-tabs>

      <!--清除未读-->
      <div class="absolute right-3 top-2.5 z-10">
        <el-link class="clear-unread-trigger" type="info" :icon="Finished" underline="never" @click="handleClearUnread">
          <span class="text-xs">{{ isSpecialUserMode ? 'Clear Unread' : '清除未读' }}</span>
        </el-link>
      </div>
    </div>

    <ContactContextMenu
        ref="contextMenuRef"
        :visible="menuVisible"
        :left="menuLeft"
        :top="menuTop"
        :selected-menu="selectedMenu"
        :current-user-id="tenantAccountStore.userInfo?.id"
        :perm-shift="tenantAccountStore.userInfo?.permShift"
        :is-english="isSpecialUserMode"
        @set-group="handleSetGroup"
        @assign-session="handleAssignSession"
        @batch-set="handleBatchSet"
        @set-top="handleSetTop"
        @cancel-set-top="handleCancelSetTop"
        @set-collect="handleSetCollect"
        @cancel-set-collect="handleCancelSetCollect"
        @set-quiet="handleSetQuiet"
        @cancel-set-quiet="handleCancelSetQuiet"
        @set-read="handleSetRead"
        @set-unread="handleSetUnRead"
        @set-invalid="handleSetInvalid"
        @cancel-set-invalid="handleCancelSetInvalid"
    />

    <BatchActionBar
        :visible="batchOperationVisile"
        :check-all="checkAll"
        :is-indeterminate="isIndeterminate"
        :selected-count="selectedCount"
        :is-disabled="isBatchActionDisabled"
        :is-over-limit="isBatchActionOverLimit"
        :can-show-batch-set-group="canShowBatchSetGroup"
        :perm-shift="tenantAccountStore.userInfo?.permShift"
        :is-english="isSpecialUserMode"
        @check-all-change="handleCheckAllChange"
        @trigger-click="handleBatchActionTriggerClick"
        @close="handleCloseBatchOperation"
        @set-group="handleSetGroup"
        @assign-session="handleAssignSession"
        @set-top="handleSetTop"
        @cancel-top="handleCancelSetTop"
        @set-collect="handleSetCollect"
        @cancel-collect="handleCancelSetCollect"
        @set-quiet="handleSetQuiet"
        @cancel-quiet="handleCancelSetQuiet"
        @set-unread="handleSetUnRead"
        @set-read="handleSetRead"
        @set-invalid="handleSetInvalid"
        @cancel-invalid="handleCancelSetInvalid"
    />

    <SettingGroupDialog
        :checked-list="dialogCheckedList"
        :selected-item="selectedMenu"
        :settingGroupVisible="settingGroupVisible"
        @update:settingGroupVisible="settingGroupVisible=$event"
        @refreshData="refreshData"
    />

    <SetTagDialog
        :checkTagIds="tagIds"
        :set-tag-visible="setTagVisible"
        @setTagData="emitSetTagData"
        @update:set-tag-visible="handleSetTagVisibleChange"
    />

    <BatchSettingGroupDialog
        :checked-list="dialogCheckedList"
        :selected-item="selectedMenu"
        :batchSettingGroupVisible="batchSettingGroupVisible"
        @update:batchSettingGroupVisible="batchSettingGroupVisible=$event"
        @refreshData="refreshData"
    />

    <AssignSessionDialog
        :checked-list="dialogCheckedList"
        :selected-item="selectedMenu"
        :assign-session-visible="assignSessionVisible"
        @update:assignSessionVisible="assignSessionVisible=$event"
        @refreshData="refreshData"
    />

    <SessionSettingDialog
        :visible="sessionSettingVisible"
        @update:visible="sessionSettingVisible = $event"
    />
  </div>
</template>

<style scoped lang="scss">
:deep(.search-wrapper .el-input__wrapper) {
  border-radius: 50px;
  min-height: 34px;
  box-shadow: 0 0 0 1px #e6e8ef inset;
}

:deep(.el-tabs__header) {
  margin: 0;
  padding: 8px 12px 6px;
}

.contact-tabs :deep(.el-tabs__header) {
  flex-shrink: 0;
  background: #fcfcfd;
}

.contact-tabs :deep(.el-tabs__content) {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.contact-tabs :deep(.el-tab-pane) {
  height: 100%;
  overflow: hidden;
}

.contact-tabs :deep(.el-tabs__nav-wrap::after) {
  left: 12px;
  right: 12px;
}

.contact-tabs :deep(.el-tabs__item) {
  height: 34px;
  line-height: 34px;
}

.session-setting-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 6px;
  border: 1px solid var(--el-border-color);
  border-radius: 10px;
  color: #999999;
  cursor: pointer;
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
}

.session-setting-trigger:hover {
  color: #5861FE;
  border-color: #C7CBFF;
  background-color: #F5F7FF;
}

.clear-unread-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(4px);
}
</style>
