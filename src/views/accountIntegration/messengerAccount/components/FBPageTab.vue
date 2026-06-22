<script setup lang="js">
import {batchDelete, getFacebookPage, getFacebookUserPage, messengerSwitch, syncFans} from "@/api/facebookPage.js";
import {ArrowDown, CaretBottom, CaretTop, Edit, InfoFilled, Loading, MoreFilled} from "@element-plus/icons-vue";
import {staticFileUrl} from "@/utils/config.js";
import EditRemarkNameDialog from "@/views/accountIntegration/messengerAccount/dialog/EditRemarkNameDialog.vue";
import {ElMessage, ElMessageBox} from "element-plus";
import {getAuthUrl} from "@/api/oauth.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import AssociatedDrawer from "@/views/accountIntegration/messengerAccount/drawer/AssociatedDrawer.vue";
import {useI18n} from 'vue-i18n'
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {VxeColumn, VxeTable} from "vxe-table";
import SyncRecordDrawer from "@/views/accountIntegration/messengerAccount/drawer/SyncRecordDrawer.vue";
import {getAuthRedirectUri, normalizeAuthUrl} from "@/utils/oauth.js";
import {getTenantTourStorageKey} from "@/utils/tour.js";
import BatchWelcomeMessageDialog from "@/views/accountIntegration/messengerAccount/dialog/BatchWelcomeMessageDialog.vue";
import emitter from "@/hooks/useEventBus.js";
import {FANS_SYNC_COMPLETED} from "@/utils/EventConfig.js";

const {tableHeight} = useTableHeight() // 表格高度
const teanAccountStore = useTenantAccountStore()
const fbTourStorageKey = computed(() => getTenantTourStorageKey('hasSeenFBTour', teanAccountStore))

const fbLoginBtnRef = ref()
const openTour = ref(false)

const handleTourClose = () => {
  sessionStorage.setItem(fbTourStorageKey.value, 'true')
  openTour.value = false
}

const scrollToTop = ref(true)
const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300
})
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const tableViewHeight = ref(240)
const TABLE_VIEW_MIN_HEIGHT = 240
const TABLE_VIEW_OFFSET = 24

let tableLayoutResizeObserver = null

const getDomElement = (target) => {
  return target?.$el || target
}

const updateTableViewHeight = async () => {
  await nextTick()

  const tableWrapperEl = getDomElement(tableWrapperRef.value)
  if (!tableWrapperEl) {
    tableViewHeight.value = TABLE_VIEW_MIN_HEIGHT
    return
  }

  const footerEl = getDomElement(tableFooterRef.value)
  const tableTop = tableWrapperEl.getBoundingClientRect().top
  const footerHeight = footerEl?.offsetHeight || 0
  const nextHeight = Math.floor(tableHeight.value - tableTop - footerHeight - TABLE_VIEW_OFFSET)

  tableViewHeight.value = Math.max(nextHeight, TABLE_VIEW_MIN_HEIGHT)
}

const initTableLayoutResizeObserver = () => {
  if (typeof ResizeObserver === 'undefined') {
    return
  }

  tableLayoutResizeObserver?.disconnect()
  tableLayoutResizeObserver = new ResizeObserver(() => {
    updateTableViewHeight()
  })

  ;[pageControlsRef.value, tableFooterRef.value].forEach((target) => {
    const element = getDomElement(target)
    if (element) {
      tableLayoutResizeObserver.observe(element)
    }
  })
}

// 获取FB公共主页列表
const tableRef = ref()
const queryForm = ref({
  name: null, // 主页昵称
  remarkName: null, // 备注名称
  fbUserId: null, // FB用户账号
  oauthStatus: null, // 授权状态 0-授权无效 1-授权有效
  messengerStatus: null, // Messenger状态 0-否 1-是
  orderType: 0, // 0-授权时间 1-最后沟通时间
  isAsc: 0, // 0-降序 1-升序
  current: 1, // 当前页码
  pageSize: 100 // 每页条数
})
const dataList = ref([]) // 数据列表
const total = ref(0) // 总数
const loading = ref(false) // 加载状态
const getFBPageDataList = async () => {
  loading.value = true
  try {
    const res = await getFacebookPage(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
    }
    loading.value = false
  } catch (e) {
    loading.value = false
    console.log(e)
  }
}

// 获取FB用户账号列表
const fbUserList = ref([]) // FB用户账号列表
const getFBUserList = async () => {
  try {
    const res = await getFacebookUserPage({current: 1, pageSize: 9999})
    if (res.status === 0) {
      fbUserList.value = res.data.records
    }
  } catch (e) {
    console.log(e)
  }
}

// 授权FB账号
const redirectUri = getAuthRedirectUri();
const authLink = ref(null);
const handleAuthFBAccount = async () => {
  try {
    const res = await getAuthUrl({
      redirectUri: redirectUri,
    })
    if (res.status === 0) {
      authLink.value = normalizeAuthUrl(res.data, redirectUri)
      window.open(authLink.value, '_self')
    }
  } catch (e) {
    console.log(e)
  }
}
// 复制授权链接
const handleCopyLink = async () => {
  try {
    const res = await getAuthUrl({
      redirectUri: redirectUri,
    })
    if (res.status === 0) {
      authLink.value = normalizeAuthUrl(res.data, redirectUri)
      await navigator.clipboard.writeText(authLink.value)
      ElMessage.success(`授权链接已复制`) // 复制成功
    }
  } catch (e) {
    console.log(e)
  }
}

const syncingFbPageIds = ref(new Set())
const addSyncingFbPageId = (fbPageId) => {
  syncingFbPageIds.value = new Set([...syncingFbPageIds.value, fbPageId])
}
const removeSyncingFbPageId = (fbPageId) => {
  const nextSyncingFbPageIds = new Set(syncingFbPageIds.value)
  nextSyncingFbPageIds.delete(fbPageId)
  syncingFbPageIds.value = nextSyncingFbPageIds
}
const isRowSyncing = (row) => {
  return syncingFbPageIds.value.has(row.fbPageId) || row.syncStatus === 'syncing'
}
const getSyncContactText = (row) => {
  return isRowSyncing(row) ? '同步中' : '同步联系人'
}
const updateRowsSyncStatus = (fbPageIds, syncStatus) => {
  const targetFbPageIds = new Set(Array.isArray(fbPageIds) ? fbPageIds : [fbPageIds])

  dataList.value = dataList.value.map((item) => {
    if (!targetFbPageIds.has(item.fbPageId)) {
      return item
    }

    return {
      ...item,
      syncStatus,
    }
  })
}

// 同步联系人
const handleSyncContact = (row) => {
  if (isRowSyncing(row) || row.oauthStatus !== 1 || row.messengerStatus !== 1) {
    return
  }

  ElMessageBox.confirm(`是否确认同步联系人？`, {
    title: `温馨提示`,
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: `确定`,
    cancelButtonText: `取消`,
  }).then(async () => {
    addSyncingFbPageId(row.fbPageId)

    try {
      const res = await syncFans({
        fbPageIds: row.fbPageId
      })
      if (res.status === 0) {
        updateRowsSyncStatus(row.fbPageId, 'syncing')
        syncRecordVisible.value = true
      }
    } finally {
      removeSyncingFbPageId(row.fbPageId)
      scrollToTop.value = false
    }
  }).catch(() => {
  })
}
// 批量同步联系人
const handleBatchSyncContact = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error(`请至少选择一条数据`)
    return
  }

  const fbPageIds = multipleSelectionList.value.map(item => item.fbPageId)

  ElMessageBox.confirm(`是否确认同步联系人？`, {
    title: `温馨提示`,
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: `确定`,
    cancelButtonText: `取消`,
  }).then(async () => {
    try {
      const res = await syncFans({
        fbPageIds: fbPageIds
      })
      if (res.status === 0) {
        updateRowsSyncStatus(fbPageIds, 'syncing')
        syncRecordVisible.value = true
      }
      scrollToTop.value = false
    } catch (e) {
      console.log(e)
    } finally {
      tableRef.value.clearCheckboxRow()
      multipleSelectionList.value = []
    }
  }).catch(() => {
    tableRef.value.clearCheckboxRow()
    multipleSelectionList.value = []
  })
}
// 关联私信客服
const addAssociatedVisible = ref(false)
const associatedData = ref(null)
const handleAssociate = (row) => {
  row.associateType = 1
  addAssociatedVisible.value = true
  associatedData.value = row
}
// 关联评论客服
const handleAssociateComment = (row) => {
  row.associateType = 3
  addAssociatedVisible.value = true
  associatedData.value = row
}
// 批量关联客服
const batchAssociatedData = ref([])
const handleBatchAssociate = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error(`请至少选择一条数据`)
    return
  }
  addAssociatedVisible.value = true
  batchAssociatedData.value = multipleSelectionList.value
}
// 关闭关联客服抽屉
const updateAssociatedDrawer = (val) => {
  addAssociatedVisible.value = val
  if (!val) {
    associatedData.value = null
    batchAssociatedData.value = []
    multipleSelectionList.value = []
  }

  tableRef.value.clearCheckboxRow()
  scrollToTop.value = false
}

// 删除主页
const handleDeletePage = (row) => {
  ElMessageBox.confirm(`删除后客服人员将无法继续接收和回复消息，是否继续？`, {
    title: `温馨提示`,
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: `确定`,
    cancelButtonText: `取消`,
  }).then(async () => {
    const res = await batchDelete({
      ids: row.id
    })
    if (res.status === 0) {
      ElMessage.success(`删除成功`)
      await getFBPageDataList()
    }
    scrollToTop.value = false
  }).catch(() => {

  })
}
// 批量删除主页
const handleBatchDelPage = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error(`请至少选择一条数据`)
    return
  }

  const ids = multipleSelectionList.value.map(item => item.id)

  ElMessageBox.confirm(`删除后客服人员将无法继续接收和回复消息，是否继续？`, {
    title: `温馨提示`,
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: `确定`,
    cancelButtonText: `取消`,
  }).then(async () => {
    const res = await batchDelete({
      ids: ids
    })
    if (res.status === 0) {
      ElMessage.success(`删除成功`)
      tableRef.value.clearCheckboxRow()
      await getFBPageDataList()
      scrollToTop.value = false
    }
  }).catch(() => {
    tableRef.value.clearCheckboxRow()
  })
}

// 批量设置欢迎语
const welcomeMessageVisible = ref(false)
const batchWelcomeMessageData = ref([])
const handleBatchWelcomeMessage = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error(`请至少选择一条数据`)
    return
  }

  batchWelcomeMessageData.value = [...multipleSelectionList.value]
  welcomeMessageVisible.value = true
}
const updateWelcomeMessageVisible = (val) => {
  welcomeMessageVisible.value = val
  if (!val) {
    multipleSelectionList.value = []
    batchWelcomeMessageData.value = []
  }

  tableRef.value.clearCheckboxRow()
  scrollToTop.value = false
}

// 编辑备注名
const remarkData = ref(null)
const editRemarkVisible = ref(false)
const handleEditRemarkName = (row) => {
  remarkData.value = row
  editRemarkVisible.value = true
}
// 是否接入主页状态切换
const switchLoading = ref(false)
const fbId = ref(null)
const handleMessengerStatusChange = async (row) => {
  if (row.messengerStatus === 0) {
    try {
      await ElMessageBox.confirm('是否确认关闭主页接入？关闭后，将无法管理该主页的会话（不会接收任何会话消息）', {
        title: `温馨提示`,
        type: 'warning',
        showCancelButton: true,
        confirmButtonText: `确定`,
        cancelButtonText: `取消`,
      })
    } catch (e) {
      row.messengerStatus = 1
      return
    }
  }

  fbId.value = row.id

  try {
    if (row.oauthStatus !== 1) {
      await ElMessageBox.alert(`该主页授权已失效，无法接入，请重新进行授权。`, {
        title: `温馨提示`,
        type: 'warning',
        showCancelButton: false,
        showConfirmButton: false,
        closeOnClickModal: true
      })
      row.messengerStatus = 0 // 重置状态为否
      return
    }

    switchLoading.value = true
    const res = await messengerSwitch({
      fbPageId: row.fbPageId,
      messengerStatus: row.messengerStatus
    })
    if (res.status === 0) {
      ElMessage.success(`切换成功`)
      await getFBPageDataList()
      fbId.value = null
    } else {
      row.messengerStatus = row.messengerStatus === 1 ? 0 : 1 // 切换失败，重置状态
    }
  } catch (e) {
    console.log(e)
  } finally {
    scrollToTop.value = false
    switchLoading.value = false
    fbId.value = null
    tableRef.value.clearCheckboxRow()
  }
}
// 批量接入主页
const handleBatchEnablePage = async () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error("请至少选择一条数据");
    return;
  }

  const targets = multipleSelectionList.value.filter((row) => row.messengerStatus !== 1);

  if (targets.length === 0) {
    ElMessage.warning("所选的主页已全部接入，无需重复操作");
    return;
  }

  try {
    await ElMessageBox.confirm(
        `确认要批量接入主页？（共 ${targets.length} 个主页）`,
        "提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          confirmButtonClass: "messagebox-custom-confirm-btn",
          cancelButtonClass: "messagebox-page-custom-cancel-btn",
          type: "warning",
        }
    );

    loading.value = true;

    let successCount = 0;
    let failCount = 0;

    for (const row of targets) {
      try {
        const res = await messengerSwitch({
          fbPageId: row.fbPageId,
          messengerStatus: 1
        })

        if (res?.status === 0) successCount += 1;
        else failCount += 1;
      } catch (e) {
        failCount += 1;
      }
    }

    if (successCount > 0) ElMessage.success(`成功接入主页 ${successCount} 个`);
    if (failCount > 0) ElMessage.error(`主页接入失败 ${failCount} 个`);

    await getFBPageDataList()
    scrollToTop.value = false
  } catch (e) {
    tableRef.value.clearCheckboxRow()
  } finally {
    loading.value = false;
    tableRef.value.clearCheckboxRow()
  }
}
// 批量取消接入主页
const handleBatchCancelPage = async () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error("请至少选择一条数据");
    return;
  }

  const targets = multipleSelectionList.value.filter((row) => row.messengerStatus === 1);

  if (targets.length === 0) {
    ElMessage.warning("所选的主页已全部取消接入，无需重复操作");
    return;
  }

  try {
    await ElMessageBox.confirm(
        `是否确认关闭主页接入？关闭后，将无法管理该主页的会话（不会接收任何会话消息）（共 ${targets.length} 个主页）。`,
        "提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          confirmButtonClass: "messagebox-custom-confirm-btn",
          cancelButtonClass: "messagebox-page-custom-cancel-btn",
          type: "warning",
        }
    );

    loading.value = true;

    let successCount = 0;
    let failCount = 0;

    for (const row of targets) {
      try {
        const res = await messengerSwitch({
          fbPageId: row.fbPageId,
          messengerStatus: 0
        })

        if (res?.status === 0) successCount += 1;
        else failCount += 1;
      } catch (e) {
        failCount += 1;
      }
    }

    if (successCount > 0) ElMessage.info(`成功取消接入主页 ${successCount} 个`);
    if (failCount > 0) ElMessage.error(`主页取消接入失败 ${failCount} 个`);

    await getFBPageDataList()
    scrollToTop.value = false
  } catch (e) {
    tableRef.value.clearCheckboxRow()
  } finally {
    loading.value = false;
    tableRef.value.clearCheckboxRow()
  }
}

// 同步记录
const syncRecordVisible = ref(false)
const syncRecord = () => {
  syncRecordVisible.value = true
}

// 选中行
const multipleSelectionList = ref([])
const handleSelectionChange = () => {
  const $table = tableRef.value
  if ($table) {
    multipleSelectionList.value = $table.getCheckboxRecords()
  }
}
const handleSelectionAllChange = () => {
  const $table = tableRef.value
  if ($table) {
    multipleSelectionList.value = $table.getCheckboxRecords()
  }
}
// 取消勾选
const handleCancelCheck = () => {
  const $table = tableRef.value
  if ($table) {
    $table.clearCheckboxRow()
    multipleSelectionList.value = []
  }
}

// 刷新数据
const refreshDataList = async () => {
  await getFBPageDataList()
  scrollToTop.value = false
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getFBPageDataList()
  scrollToTop.value = true
}

// 更新每页条数
const handleUpdateCurrentSize = (val) => {
  queryForm.value.pageSize = val
  getFBPageDataList()
  scrollToTop.value = true
}

const getSortIconColor = (orderType, isAsc) => {
  return queryForm.value.orderType === orderType && queryForm.value.isAsc === isAsc ? '#5861FE' : '#C0C4CC'
}

const handleSortChange = async (orderType, isAsc) => {
  if (loading.value) {
    return
  }

  if (queryForm.value.orderType === orderType && queryForm.value.isAsc === isAsc) {
    return
  }

  queryForm.value.orderType = orderType
  queryForm.value.isAsc = isAsc
  queryForm.value.current = 1
  await getFBPageDataList()
  scrollToTop.value = true
}

const withVNode = (data) => {
  return h(
      'div',
      {
        style: {color: '#FFFFFF', width: '300px', textAlign: 'justify'}
      },
      [
        h('span', data.cellValue)
      ]
  )
}

// 监听粉丝同步完成事件
const handleSyncFans = (data) => {
  if (!data) return

  const index = dataList.value.findIndex(item => item.fbPageId === data.channelId)
  if (index === -1) return
  const item = dataList.value[index]
  item.syncStatus = 'completed'
}

watch(tableHeight, () => {
  updateTableViewHeight()
}, {flush: 'post'})

onMounted(() => {
  emitter.on(FANS_SYNC_COMPLETED, handleSyncFans)

  getFBUserList()
  getFBPageDataList()

  nextTick(() => {
    updateTableViewHeight()
    initTableLayoutResizeObserver()
  })

  const hasSeenTour = sessionStorage.getItem(fbTourStorageKey.value)
  if (teanAccountStore.userInfo?.id === 299 && !hasSeenTour) {
    openTour.value = true
  }
})

onUnmounted(() => {
  emitter.off(FANS_SYNC_COMPLETED, handleSyncFans)
  tableLayoutResizeObserver?.disconnect()
})

defineExpose({
  getFBPageDataList,
  getFBUserList
})
</script>

<template>
  <div class="">
    <div ref="pageControlsRef">
      <el-form :model="queryForm" inline @keyup.enter="getFBPageDataList">
        <el-form-item label="公共主页：">
          <el-input
              v-model="queryForm.name"
              placeholder="请输入主页昵称或ID"
              clearable
              style="width: 150px;"
              @clear="getFBPageDataList"
          />
        </el-form-item>
        <el-form-item label="备注名：">
          <el-input
              v-model="queryForm.remarkName"
              placeholder="请输入"
              clearable
              style="width: 150px;"
              @clear="getFBPageDataList"
          />
        </el-form-item>
        <el-form-item label="FB用户账号：">
          <el-select
              v-model="queryForm.fbUserId"
              placeholder="请选择"
              clearable
              style="width: 150px;"
              @change="getFBPageDataList"
          >
            <el-option
                v-for="item in fbUserList"
                :key="item.id"
                :label="item.name"
                :value="item.fbUserId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="FB授权状态：">
          <el-select
              v-model="queryForm.oauthStatus"
              placeholder="请选择"
              clearable
              style="width: 120px;"
              @change="getFBPageDataList"
          >
            <el-option label="授权有效" :value="1"/>
            <el-option label="授权失效" :value="0"/>
          </el-select>
        </el-form-item>
        <el-form-item label="是否接入主页：">
          <el-select
              v-model="queryForm.messengerStatus"
              placeholder="请选择"
              clearable
              style="width: 90px;"
              @change="getFBPageDataList"
          >
            <el-option label="是" :value="1"/>
            <el-option label="否" :value="0"/>
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="getFBPageDataList">查询</el-button>
        </el-form-item>
      </el-form>

      <div class="flex flex-wrap justify-between items-start gap-3 mb-5">
        <div class="flex flex-wrap items-center gap-2">
          <el-text>更多操作：</el-text>
          <template v-if="teanAccountStore.userInfo?.id === 299">
            <el-button ref="fbLoginBtnRef" type="primary" @click="handleAuthFBAccount">
              <template #icon>
                <div class="flex flex-shrink-0 items-center justify-center w-5 h-5 bg-white rounded-full overflow-hidden">
                  <img src="@/assets/images/facebook.png" alt="Facebook" class="w-full h-full object-cover pt-0.5"/>
                </div>
              </template>
              <span>Login with Facebook</span>
            </el-button>
          </template>

          <template v-else>
            <el-dropdown>
              <el-button type="primary" @click="handleAuthFBAccount">
                <span>授权Facebook主页</span>
                <el-icon class="el-icon--right">
                  <arrow-down/>
                </el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="handleAuthFBAccount">授权Facebook账号</el-dropdown-item>
                  <el-dropdown-item @click="handleCopyLink">复制授权链接</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>

          <el-dropdown>
            <el-button type="primary">
              <span>批量操作</span>
              <el-icon class="el-icon--right">
                <arrow-down/>
              </el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleBatchSyncContact">同步联系人</el-dropdown-item>
                <el-dropdown-item @click="handleBatchAssociate">关联客服</el-dropdown-item>
                <el-dropdown-item @click="handleBatchEnablePage">接入主页</el-dropdown-item>
                <el-dropdown-item @click="handleBatchCancelPage">取消接入主页</el-dropdown-item>
                <el-dropdown-item @click="handleBatchDelPage">删除主页</el-dropdown-item>
                <el-dropdown-item @click="handleBatchWelcomeMessage">设置欢迎语</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <el-button type="primary" @click="syncRecord">同步记录</el-button>
        </div>
      </div>
    </div>

    <div ref="tableWrapperRef">
      <vxe-table
          ref="tableRef"
          v-loading="loading"
          border
          align="center"
          show-overflow
          :data="dataList"
          :height="tableViewHeight"
          :row-config="{isHover: true}"
          :column-config="{resizable: true}"
          :virtual-y-config="{enabled: true, gt: 50, scrollToTopOnChange: scrollToTop}"
          :tooltip-config="tooltipConfig"
          @checkbox-change="handleSelectionChange"
          @checkbox-all="handleSelectionAllChange"
          style="width: 100%"
      >
        <vxe-column type="checkbox" width="55" fixed="left"/>
        <vxe-column title="序号" type="seq" width="55" fixed="left"/>
        <vxe-column title="公共主页" min-width="200" :show-overflow="false">
          <template #default="{row}">
            <div class="flex justify-center items-center gap-2">
              <div class="flex items-center">
                <el-image
                    class="w-6 h-6 rounded-full mr-1"
                    :src="staticFileUrl+row.avatar"
                    alt=""
                    lazy
                >
                  <template #error>
                    <img class="w-6 h-6 rounded-full mr-1" src="@/assets/images/avatar.png" alt=""/>
                  </template>
                </el-image>
              </div>

              <div class="flex flex-col items-start">
                <OverflowTooltip
                    :text="row.name"
                    :use-cell-width="true"
                    :offset="56"
                    placement="top"
                />
                <span class="text-[#999] text-xs">{{ row.fbPageId }}</span>
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column title="FB用户账号" min-width="180">
          <template #default="{row}">
            <div class="flex flex-col items-center">
              <OverflowTooltip :text="row.fbUserName"/>
              <span class="text-[#999] text-xs">{{ row.fbUserId }}</span>
            </div>
          </template>
        </vxe-column>
        <vxe-column title="备注名" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <div v-if="row.remarkName" class="flex items-center justify-center gap-1">
              <OverflowTooltip :text="row.remarkName"/>

              <el-icon class="ml-1 cursor-pointer" @click="handleEditRemarkName(row)">
                <Edit/>
              </el-icon>
            </div>

            <el-icon v-else class="ml-1 cursor-pointer" @click="handleEditRemarkName(row)">
              <Edit/>
            </el-icon>
          </template>
        </vxe-column>
        <vxe-column title="关联私信客服" min-width="110" show-overflow-tooltip>
          <template #default="{row}">
            <div class="flex items-center justify-center">
              <span class="cursor-pointer truncate" style="color: #5861FE;" @click="handleAssociate(row)">{{ row.associatedQty }}</span>
            </div>
          </template>
        </vxe-column>
        <vxe-column title="关联评论客服" min-width="110" show-overflow-tooltip>
          <template #default="{row}">
            <div class="flex items-center justify-center">
              <span class="cursor-pointer truncate" style="color: #5861FE;" @click="handleAssociateComment(row)">{{ row.cmAssociatedQty }}</span>
            </div>
          </template>
        </vxe-column>
        <vxe-column title="客户数" min-width="100" show-overflow-tooltip>
          <template #default="{row}">
            <div class="flex items-center justify-center">
              <span class="truncate" style="color: #5861FE;">{{ row.sessionCount }}</span>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="violationCode" title="违规代码" min-width="100" show-overflow-tooltip/>
        <vxe-column field="violationMsg" title="违规信息" min-width="300" show-overflow-tooltip :tooltip-formatter="withVNode">
          <template #default="{row}">
            <span v-if="row.violationMsg">{{ row.violationMsg }}</span>
            <span v-else>-</span>
          </template>
        </vxe-column>
        <vxe-column field="violationTime" title="违规时间" min-width="180" show-overflow-tooltip>
          <template #default="{row}">
            <span v-if="row.violationTime">{{ row.violationTime }}</span>
            <span v-else>-</span>
          </template>
        </vxe-column>
        <vxe-column field="authorizationTime" min-width="180" show-overflow-tooltip>
          <template #title>
            <div class="flex items-center justify-center">
              <div class="mr-1">授权时间</div>
              <div class="flex flex-col">
                <el-icon
                    size="16"
                    class="cursor-pointer"
                    :color="getSortIconColor(0, 1)"
                    @click="handleSortChange(0, 1)"
                >
                  <CaretTop/>
                </el-icon>
                <el-icon
                    size="16"
                    class="-mt-1 cursor-pointer"
                    :color="getSortIconColor(0, 0)"
                    @click="handleSortChange(0, 0)"
                >
                  <CaretBottom/>
                </el-icon>
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="lastChatTime" min-width="180" show-overflow-tooltip>
          <template #title>
            <div class="flex items-center justify-center">
              <div class="mr-1">最后沟通时间</div>
              <div class="flex flex-col">
                <el-icon
                    size="16"
                    class="cursor-pointer"
                    :color="getSortIconColor(1, 1)"
                    @click="handleSortChange(1, 1)"
                >
                  <CaretTop/>
                </el-icon>
                <el-icon
                    size="16"
                    class="-mt-1 cursor-pointer"
                    :color="getSortIconColor(1, 0)"
                    @click="handleSortChange(1, 0)"
                >
                  <CaretBottom/>
                </el-icon>
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="recentSyncTime" title="最近同步时间" min-width="180" show-overflow-tooltip>
          <template #default="{row}">
            <span v-if="row.recentSyncTime">{{ row.recentSyncTime }}</span>
            <span v-else>-</span>
          </template>
        </vxe-column>
        <vxe-column field="ruleName" title="私信欢迎语" min-width="180" show-overflow-tooltip>
          <template #default="{row}">
            <el-tooltip v-if="row.ruleName" :content="row.ruleName" placement="top">
              <div class="welcome-rule-tag-wrapper">
                <el-tag type="success" class="welcome-rule-tag">
                  <span class="welcome-rule-tag__text">{{ row.ruleName }}</span>
                </el-tag>
              </div>
            </el-tooltip>
            <span v-else>未设置</span>
          </template>
        </vxe-column>
        <vxe-column fixed="right" title="FB授权状态" min-width="110" show-overflow-tooltip>
          <template #default="{row}">
            <el-tag effect="dark" type="success" v-if="row.oauthStatus === 1">授权有效</el-tag>
            <el-tag effect="dark" type="info" v-else>授权失效</el-tag>
          </template>
        </vxe-column>
        <vxe-column fixed="right" min-width="130" show-overflow-tooltip>
          <template #header>
            <div class="flex items-center">
              <span>是否接入主页</span>
              <el-tooltip placement="top">
                <template #content>
                  <div>1、接入FB公共主页后，可接收来自粉丝的私信与帖子评论消息；</div>
                  <div>2、每接入一个公共主页，需要消耗一个端口，若套餐端口不足，可联系客服。</div>
                </template>
                <el-icon class="ml-1 cursor-pointer" color="#909399">
                  <InfoFilled/>
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <template #default="{row}">
            <el-switch
                v-model="row.messengerStatus"
                :disabled="row.oauthStatus !== 1"
                :active-value="1"
                :inactive-value="0"
                :loading="row.id === fbId ? switchLoading : false"
                style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                @change="handleMessengerStatusChange(row)"
            />
          </template>
        </vxe-column>
        <vxe-column fixed="right" title="操作" min-width="150">
          <template #default="{row}">
            <div class="flex items-center justify-center gap-2">
              <el-link
                  :disabled="row.oauthStatus !== 1 || row.messengerStatus !== 1 || isRowSyncing(row)"
                  :style="{color: row.oauthStatus !== 1 || row.messengerStatus !== 1 || isRowSyncing(row) ? '#DCDFE6' : '#5861FE'}"
                  underline="never"
                  @click="handleSyncContact(row)"
              >
                <span>{{ getSyncContactText(row) }}</span>
                <el-icon v-if="isRowSyncing(row)" class="is-loading ml-1">
                  <Loading/>
                </el-icon>
              </el-link>

              <el-dropdown trigger="hover">
                <div class="flex items-center justify-center">
                  <span class="text-[#5861FE]">更多</span>
                  <el-icon :size="16" class="cursor-pointer rotate-90" color="#5861FE">
                    <MoreFilled/>
                  </el-icon>
                </div>

                <template #dropdown>
                  <el-dropdown-menu class="w-full flex flex-col items-center">
                    <el-dropdown-item class="w-full flex justify-center" @click="handleAssociate(row)">
                      <span>关联客服</span>
                    </el-dropdown-item>
                    <el-dropdown-item class="w-full flex justify-center" @click="handleDeletePage(row)">
                      <span>删除主页</span>
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </vxe-column>
      </vxe-table>
    </div>

    <div ref="tableFooterRef" class="flex flex-wrap items-center gap-3 mt-1.5">
      <div class="flex items-center flex-1 text-xs">
        <div class="">共{{ total }}个主页，已勾选{{ multipleSelectionList.length }}个</div>
        <div class="text-primary cursor-pointer ml-4" @click="handleCancelCheck">取消勾选</div>
      </div>
      <pagination
          class="flex items-center"
          :total="total"
          :current-page="queryForm.current"
          :page-size="queryForm.pageSize"
          :page-sizes="[20,50,100,300,500]"
          layout="total, sizes, prev, pager, next, jumper"
          @update:currentPage="handleUpdateCurrentPage"
          @update:pageSize="handleUpdateCurrentSize"
      />
    </div>

    <!--编辑备注名对话框-->
    <EditRemarkNameDialog
        :edit-remark-visible="editRemarkVisible"
        :remark-data="remarkData"
        @update:editRemarkVisible="editRemarkVisible = $event"
        @refreshData="refreshDataList"
    />

    <!--关联客服-->
    <AssociatedDrawer
        :associated-drawer="addAssociatedVisible"
        :associated-data="associatedData"
        :batch-associated-data="batchAssociatedData"
        @update:associatedDrawer="updateAssociatedDrawer"
        @refreshData="refreshDataList"
    />

    <SyncRecordDrawer
        :sync-record-visible="syncRecordVisible"
        @update:sync-record-visible="syncRecordVisible=$event"
    />

    <BatchWelcomeMessageDialog
        :batch-welcome-message-visible="welcomeMessageVisible"
        :selected-pages="batchWelcomeMessageData"
        @update:batchWelcomeMessageVisible="updateWelcomeMessageVisible"
        @refreshData="refreshDataList"
    />

    <el-tour
        v-model="openTour"
        :show-close="false"
        :close-on-press-escape="false"
        @close="handleTourClose"
        @finish="handleTourClose"
    >
      <el-tour-step
          :target="fbLoginBtnRef?.$el"
          :next-button-props="{children: 'OK', onClick: () => {}}"
      >
        <div class="flex flex-col items-center justify-center gap-2">
          <div>您可以点击此处进行Facebook账号登录</div>
          <div>You can click here to log in with your Facebook account.</div>
        </div>
      </el-tour-step>
    </el-tour>
  </div>
</template>

<style scoped lang="scss">
.ellipsis {
  display: inline-block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 180px;
}

.welcome-rule-tag-wrapper {
  display: flex;
  justify-content: center;
  width: 100%;
  min-width: 0;
  overflow: hidden;
}

.welcome-rule-tag {
  display: inline-flex;
  align-items: center;
  max-width: 180px;
  min-width: 0;
  overflow: hidden;
}

.welcome-rule-tag__text {
  display: inline-block;
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}

.welcome-rule-tag:deep(.el-tag__content) {
  display: block;
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
}
</style>