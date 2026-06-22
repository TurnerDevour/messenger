<script setup lang="js">
import dayjs from "dayjs";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {getChannelPage} from "@/api/tenantInfo.js";
import {InfoFilled} from "@element-plus/icons-vue";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {listAllTags} from "@/api/userTag.js";
import {confirmSelection, getFansPage} from "@/api/fans.js";
import {staticFileUrl} from "@/utils/config.js";
import {useCustomerStore} from "@/store/modules/useCustomerStore.js";
import {VxeColumn, VxeTable} from "vxe-table";
import useQuickSelection from "@/hooks/useQuickSelection.js";

const {tableHeight} = useTableHeight();
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const actionFooterRef = ref()
const {availableHeight: tableViewHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef, actionFooterRef],
  minHeight: 220,
})
const customerStore = useCustomerStore();
let tabHeightRefreshTimer = null

const refreshTabTableHeight = async () => {
  await nextTick()
  await refreshAvailableHeight()

  clearTimeout(tabHeightRefreshTimer)
  tabHeightRefreshTimer = setTimeout(() => {
    refreshAvailableHeight()
  }, 320)
}

const props = defineProps({
  langList: {
    type: Object,
    default: () => ({
      sourceLanguages: {},
      targetLanguages: {}
    })
  },
  selectedCustomerList: {
    type: Array,
    default: () => []
  },
  recipientIds: {
    type: Array,
    default: () => []
  },
  recipientType: {
    type: Number,
    default: 1
  },
  fanQueryCondition: {
    type: Object,
    default: null
  },
  fanQueryLimit: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(["close", 'confirm']);

const scrollToTop = ref(false)
const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300
})
const channelType = ref('messenger') // 渠道类型 messenger|| instagram
const tagType1 = ref(1) // 标签类型 1-值包含 2-值不包含
const tagType2 = ref(2) // 标签类型 1-值包含 2-值不包含
const createDefaultQueryForm = () => ({
  nickName: null, // 客户昵称
  remarkName: null, // 备注名称
  channelIds: [], // 渠道ID集合
  channelId: null, // 渠道ID
  owner: null, // 接待客服
  tagIds: [], // 标签ID集合
  notTagIds: [], // 排除标签ID集合
  fansType: 1, // 客户类型 1-私信 3-评论
  lastChatTime: '', // 最后会话时间-开始
  lastChatTimeEnd: '', // 最后会话时间-结束
  createTime: '', // 创建时间-开始
  createTimeEnd: '', // 创建时间-结束
  lastActiveTime: '', // 客户最后回复时间-开始
  lastActiveTimeEnd: '', // 客户最后回复时间-结束
  messengerStatus: 1, // 1-有效 0-无效
})
const queryForm = ref(createDefaultQueryForm())

// 获取客户列表
const tableRef = ref()
const dataList = ref([])
const total = ref(0)
const pageCurrent = ref(1)
const pageSize = ref(100)
const loading = ref(false)
const getCustomerList = async () => {
  loading.value = true
  try {
    const payload = {
      ...queryForm.value,
      current: pageCurrent.value,
      size: pageSize.value,
    }

    const res = await getFansPage(payload)
    if (res.status === 0) {
      const sourceLanguages = props.langList?.sourceLanguages || {}
      dataList.value = res.data.records.map(item => {
        Object.keys(sourceLanguages).forEach(key => {
          if (key !== 'auto' && item.nativeLanguage === key) {
            item.langText = sourceLanguages[key]
          }
        })
        return item
      })
      total.value = res.data.total
      await nextTick()
      await applyPageSelection()
      await refreshTabTableHeight()
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

// 用户选择前N个粉丝，返回实际数量和对应的渠道ID列表
const selectLoading = ref(false)
const selectedChannelIds = ref([])
const selectedCustomerTotalCount = ref(0)
const getSelectionList = async () => {
  selectLoading.value = true
  try {
    const res = await confirmSelection({
      ...queryForm.value,
      current: pageCurrent.value,
      size: pageSize.value,
      selectCount: displaySelectedCount.value,
    })
    if (res.status === 0) {
      selectedChannelIds.value = res.data.channelIds
      selectedCustomerTotalCount.value = res.data.count
    }
  } catch (e) {
    console.log(e)
  } finally {
    selectLoading.value = false
  }
}

// 获取客服账号列表
const subAccountList = ref([])
const getSubAccountList = async () => {
  const res = await getSubAccountPageApi({page: {current: 1, size: 9999}})
  if (res.status === 0) {
    subAccountList.value = res.data.records
  }
}

// 获取所有标签列表
const allTagList = ref([])
const getTagList = async () => {
  try {
    const res = await listAllTags()
    allTagList.value = res.data
  } catch (e) {
    console.log(e)
  }
}

const getTagTooltipContent = (tags = []) => {
  return (tags || [])
      .map(tag => tag?.tagText)
      .filter(Boolean)
      .join('、')
}

const buildFanQueryCondition = () => {
  return {
    ...queryForm.value,
    tagIds: [...queryForm.value.tagIds],
    notTagIds: [...queryForm.value.notTagIds],
    channelType: channelType.value,
  }
}
const {
  selectedRows,
  selectedIds,
  selectedList: multipleSelection,
  isQuickSelectMode,
  isAllSelectedDisplay,
  manualSelectedCount,
  displaySelectedCount,
  resetSelectionState,
  applyPageSelection,
  selectCurrentPageRows,
  handleSelectionChange,
  handleSelectionAllChange,
  handleSelectAll,
  handleInputSelectNum,
  handleClearAll,
} = useQuickSelection({
  tableRef,
  dataList,
  total,
  keyField: 'sessionId',
  buildQuickQueryCondition: buildFanQueryCondition,
})
const selectedRecipientType = computed(() => isQuickSelectMode.value ? 3 : 1)

const applyRecipientTypeThreeSelectionState = async () => {
  initializeSelectedCustomers(props.selectedCustomerList, props.recipientIds)

  if (props.fanQueryLimit >= total.value && total.value > 0) {
    isAllSelectedDisplay.value = true
    manualSelectedCount.value = null
  } else if (props.fanQueryLimit > 0) {
    manualSelectedCount.value = props.fanQueryLimit
    isAllSelectedDisplay.value = false
  }

  if (dataList.value.length > 0) {
    await selectCurrentPageRows()
  }
}

const restoreQueryState = () => {
  queryForm.value = createDefaultQueryForm()
  channelType.value = 'messenger'
  dateConversationRange.value = null
  dateResponseRange.value = null
  dateCreateTimeRange.value = null

  if (props.recipientType === 3 && props.fanQueryCondition) {
    queryForm.value = {
      ...createDefaultQueryForm(),
      ...props.fanQueryCondition,
      tagIds: [...(props.fanQueryCondition.tagIds || [])],
      notTagIds: [...(props.fanQueryCondition.notTagIds || [])],
    }
    channelType.value = props.fanQueryCondition.channelType || 'messenger'

    if (queryForm.value.lastChatTime && queryForm.value.lastChatTimeEnd) {
      dateConversationRange.value = [queryForm.value.lastChatTime, queryForm.value.lastChatTimeEnd]
    }
    if (queryForm.value.lastActiveTime && queryForm.value.lastActiveTimeEnd) {
      dateResponseRange.value = [queryForm.value.lastActiveTime, queryForm.value.lastActiveTimeEnd]
    }
    if (queryForm.value.createTime && queryForm.value.createTimeEnd) {
      dateCreateTimeRange.value = [queryForm.value.createTime, queryForm.value.createTimeEnd]
    }
  }
}

const initializeSelectedCustomers = (customerList = [], recipientIds = []) => {
  const selectedRowMap = new Map()
  const normalizedRecipientIds = Array.isArray(recipientIds)
      ? recipientIds.filter(item => item !== undefined && item !== null)
      : []

  customerList.forEach(row => {
    if (row?.sessionId !== undefined && row?.sessionId !== null) {
      selectedRowMap.set(row.sessionId, row)
    }
  })

  selectedRows.value = Array.from(selectedRowMap.values())
  selectedIds.value = new Set([
    ...normalizedRecipientIds,
    ...selectedRows.value.map(row => row.sessionId)
  ])
}

// 显示聊天记录抽屉
const showChatRecordDrawer = ref(false)
const showChatRecord = (row) => {
  customerStore.setCustomerData(row)
  showChatRecordDrawer.value = true
}

// 更新当前页
const handleUpdateCurrentPage = async (val) => {
  pageCurrent.value = val
  await getCustomerList()
  scrollToTop.value = true
}

// 更新每页条数
const handleUpdateCurrentSize = async (val) => {
  pageSize.value = val
  await getCustomerList()
  scrollToTop.value = true
}

// 获取社媒账号列表
const channelList = ref([])
const getChannelList = async () => {
  try {
    const res = await getChannelPage({
      current: 1,
      size: 9999,
      channelType: channelType.value,
    })
    if (res.status === 0) {
      channelList.value = res.data.records
    }
  } catch (e) {
    console.log(e)
  }
}

const dateConversationRange = ref(null)
const handleConversationDateChange = (val) => {
  if (val) {
    queryForm.value.lastChatTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.lastChatTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getCustomerList()
  } else {
    queryForm.value.lastChatTime = ''
    queryForm.value.lastChatTimeEnd = ''
    getCustomerList()
  }
}

const dateResponseRange = ref(null)
const handleResponseDateChange = (val) => {
  if (val) {
    queryForm.value.lastActiveTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.lastActiveTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getCustomerList()
  } else {
    queryForm.value.lastActiveTime = ''
    queryForm.value.lastActiveTimeEnd = ''
    getCustomerList()
  }
}

const dateCreateTimeRange = ref(null)
const handleCreateTimeDateChange = (val) => {
  if (val) {
    queryForm.value.createTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.createTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getCustomerList()
  } else {
    queryForm.value.createTime = ''
    queryForm.value.createTimeEnd = ''
    getCustomerList()
  }
}

const handleClose = () => {
  handleClearAll()
  emit('close')
}

// 确定筛选
const handleConfirm = async () => {
  await getSelectionList()
  emit('confirm', {
    recipientType: selectedRecipientType.value,
    customerList: selectedChannelIds.value,
    selectedCustomerTotalCount: selectedCustomerTotalCount.value,
    fanQueryCondition: selectedRecipientType.value === 3 ? buildFanQueryCondition() : null,
    fanQueryLimit: selectedRecipientType.value === 3 ? displaySelectedCount.value : 0,
  })
  handleClose()
}

watch(() => [props.selectedCustomerList, props.recipientIds, props.recipientType, props.fanQueryCondition, props.fanQueryLimit], async () => {
  resetSelectionState()
  restoreQueryState()

  if (props.recipientType === 3 && props.fanQueryLimit > 0) {
    await applyRecipientTypeThreeSelectionState()
    return
  }

  initializeSelectedCustomers(props.selectedCustomerList, props.recipientIds)
  await nextTick()
  await applyPageSelection()
}, {
  immediate: true,
  deep: true
})

onMounted(async () => {
  await refreshTabTableHeight()
  restoreQueryState()
  initializeSelectedCustomers(props.selectedCustomerList, props.recipientIds)
  await getCustomerList()

  if (props.recipientType === 3 && props.fanQueryLimit > 0) {
    await applyRecipientTypeThreeSelectionState()
  } else {
    await applyPageSelection()
  }

  getTagList()
  getChannelList()
  getSubAccountList()
})

onBeforeUnmount(() => {
  clearTimeout(tabHeightRefreshTimer)
})

</script>

<template>
  <div class="flex h-[93vh] min-h-0 flex-col">
    <div ref="pageControlsRef">
      <el-form :model="queryForm" inline @keyup.enter="getCustomerList">
        <el-form-item label="客户昵称：">
          <el-input
              v-model.trim="queryForm.nickName"
              placeholder="请输入"
              clearable
              style="width: 150px;"
              @clear="getCustomerList"
          />
        </el-form-item>
        <el-form-item label="备注名：">
          <el-input
              v-model.trim="queryForm.remarkName"
              placeholder="请输入"
              clearable
              style="width: 150px;"
              @clear="getCustomerList"
          />
        </el-form-item>
        <el-form-item label="社媒账号：">
          <el-select
              v-model="channelType"
              placeholder="请选择"
              style="width: 120px;"
              @change="getChannelList"
          >
            <el-option label="Facebook" value="messenger"/>
            <el-option label="Instagram" value="instagram"/>
          </el-select>
          <el-select
              v-model="queryForm.channelIds"
              filterable
              placeholder="请选择"
              style="width: 200px;"
              clearable
              multiple
              collapse-tags
              @change="getCustomerList"
          >
            <el-option
                v-for="item in channelList"
                :key="item.channelId"
                :label="item.channelName"
                :value="item.channelId"
                style="padding: 0 10px;"
            >
              <div class="flex w-full min-w-0 items-center justify-between gap-2">
                <span class="flex-1 line-clamp-1">{{ item.channelName }}</span>
                <el-tag
                    v-if="item?.channelAccountsStatus?.messengerStatus !== 1"
                    size="small"
                    type="info"
                    round
                    class="shrink-0"
                >
                  无效
                </el-tag>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="社媒账号状态：">
          <el-select
              v-model="queryForm.messengerStatus"
              placeholder="请选择"
              style="width: 80px"
              @change="getCustomerList"
          >
            <el-option label="有效" :value="1"/>
            <el-option label="无效" :value="0"/>
          </el-select>
        </el-form-item>
        <el-form-item label="接待客服：">
          <el-select
              v-model="queryForm.owner"
              placeholder="请选择"
              clearable
              style="width: 150px;"
              @change="getCustomerList"
          >
            <el-option
                v-for="item in subAccountList"
                :key="item.id"
                :label="item.employeeName"
                :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="标签：">
          <div class="flex items-center space-x-2">
            <el-select v-model="tagType1" placeholder="请选择" style="width: 100px">
              <el-option label="值包含" :value="1"/>
            </el-select>
            <el-select
                v-model="queryForm.tagIds"
                placeholder="请选择"
                multiple
                collapse-tags
                clearable
                style="width: 180px;"
                @change="getCustomerList"
            >
              <el-option
                  v-for="item in allTagList"
                  :key="item.id"
                  :label="item.tagText"
                  :value="item.id"
              />
            </el-select>

            <el-select v-model="tagType2" placeholder="请选择" style="width: 100px">
              <el-option label="值不包含" :value="2"/>
            </el-select>
            <el-select
                v-model="queryForm.notTagIds"
                placeholder="请选择"
                multiple
                collapse-tags
                clearable
                style="width: 180px;"
                @change="getCustomerList"
            >
              <el-option
                  v-for="item in allTagList"
                  :key="item.id"
                  :label="item.tagText"
                  :value="item.id"
              />
            </el-select>
          </div>
        </el-form-item>
        <el-form-item label="最后沟通时间：">
          <el-date-picker
              v-model="dateConversationRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              placeholder="请选择"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleConversationDateChange"
          />
        </el-form-item>
        <el-form-item label="客户最后回复时间：">
          <el-date-picker
              v-model="dateResponseRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              placeholder="请选择"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleResponseDateChange"
          />
        </el-form-item>
        <el-form-item label="创建时间：">
          <el-date-picker
              v-model="dateCreateTimeRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              placeholder="请选择"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleCreateTimeDateChange"
          />
        </el-form-item>
        <el-form-item>
          <el-button class="mr-2" dark color="#5861FE" @click="getCustomerList">搜索</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div ref="tableWrapperRef" class="flex-1 min-h-0">
      <vxe-table
          ref="tableRef"
          border
          align="center"
          show-overflow
          :data="dataList"
          v-loading="loading"
          :height="tableViewHeight"
          :row-config="{isHover: true, keyField: 'sessionId'}"
          :column-config="{resizable: true}"
          :virtual-y-config="{enabled: true, gt: 50, scrollToTopOnChange: scrollToTop}"
          :tooltip-config="tooltipConfig"
          @checkbox-change="handleSelectionChange"
          @checkbox-all="handleSelectionAllChange"
          style="width: 100%"
      >
        <vxe-column title="序号" type="seq" width="50" fixed="left"/>
        <vxe-column fixed title="客户昵称" min-width="240">
          <template #default="{row}">
            <div class="flex items-center">
              <div class="flex items-center flex-1">
                <div class="">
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

                <div class="flex items-center ml-2" @click="showChatRecord(row)">
                  <OverflowTooltip
                      :text="row.nickName"
                      :use-cell-width="true"
                      :offset="row?.duplicateFanStatus === 1 ? 100 : 45"
                      placement="top"
                  />
                </div>
              </div>

              <div v-if="row?.duplicateFanStatus === 1" class="text-stone-500 text-xs mr-1">
                <span class="p-0.5 border border-stone-400 rounded">重粉</span>
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="remarkName" min-width="150" title="备注名">
          <template #default="{row}">
            <el-text v-if="row.remarkName">{{ row.remarkName }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="channelType" title="社媒平台" width="120">
          <template #default="{row}">
            <div v-if="row.channelType === 'instagram'" class="flex items-center justify-center">
              <img class="w-4 h-4" src="@/assets/images/instagram2.png" alt=""/>
              <span class="ml-2">Instagram</span>
            </div>
            <div v-else-if="row.channelType === 'messenger'" class="flex items-center justify-center">
              <img class="w-4 h-4" src="@/assets/images/messenger2.png" alt=""/>
              <span class="ml-2">Facebook</span>
            </div>
          </template>
        </vxe-column>
        <vxe-column title="社媒账号" width="180" :show-overflow="false">
          <template #default="{row}">
            <div class="flex items-center">
              <div class="flex items-center flex-1">
                <OverflowTooltip
                    :text="row.channelName"
                    :use-cell-width="true"
                    :offset="56"
                    placement="top"
                />
              </div>

              <div>
                <el-tag type="info" v-if="row?.channelAccountsStatus?.messengerStatus !== 1">无效</el-tag>
                <el-tag type="success" v-else>有效</el-tag>
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="employeeName" title="接待客服" width="120">
          <template #default="{row}">
            <el-text v-if="row.employeeName">{{ row.employeeName }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="tags" title="标签" width="230" :show-overflow="false">
          <template #default="{ row }">
            <el-tooltip
                :disabled="!getTagTooltipContent(row.tags)"
                effect="dark"
                placement="top"
            >
              <template #content>
                <div class="max-w-[400px]">{{ getTagTooltipContent(row.tags) }}</div>
              </template>
              <div class="tag-cell">
                <el-tag
                    v-for="tag in row.tags"
                    :key="tag?.id || tag?.tagText"
                    class="tag-cell__item"
                    type="primary"
                    size="small"
                >
                  {{ tag.tagText }}
                </el-tag>
              </div>
            </el-tooltip>
          </template>
        </vxe-column>
        <vxe-column field="lastChatTime" title="最后沟通时间" width="180">
          <template #default="{row}">
            <el-text v-if="row.lastChatTime">{{ row.lastChatTime }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="lastActiveTime" title="客户最后回复时间" width="180">
          <template #default="{row}">
            <el-text v-if="row.lastActiveTime">{{ row.lastActiveTime }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="lang" title="客户语言" width="120">
          <template #default="{row}">
            <el-text v-if="row.langText" truncated>{{ row.langText }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="createTime" title="创建时间" width="180">
          <template #default="{row}">
            <el-text v-if="row.createTime" truncated>{{ row.createTime }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column width="200">
          <template #header>
            <div class="flex items-center justify-center">
              <span>ID</span>
              <el-tooltip effect="dark" content="指Meta官方返回的用户识别号，非FB帐号" placement="top">
                <el-icon class="ml-1 cursor-pointer" color="#909399">
                  <InfoFilled/>
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <template #default="{row}">
            <el-text v-if="row.channelUserId" truncated>{{ row.channelUserId }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column width="100">
          <template #header>
            <div class="flex items-center justify-center">
              <span>性别</span>
              <el-tooltip effect="dark" content="默认从Mate官方提供的信息自动同步，若对方没有设置性别则为空" placement="top">
                <el-icon class="ml-1 cursor-pointer" color="#909399">
                  <InfoFilled/>
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <template #default="{row}">
            <el-text v-if="row.gender === 'male'" truncated>男</el-text>
            <el-text v-else-if="row.gender === 'female'">女</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column width="100">
          <template #header>
            <div class="flex items-center justify-center">
              <span>地区</span>
              <el-tooltip effect="dark" content="默认从Mate官方提供的信息自动同步，若对方没有设置地区则为空" placement="top">
                <el-icon class="ml-1 cursor-pointer" color="#909399">
                  <InfoFilled/>
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <template #default="{row}">
            <el-text>-</el-text>
          </template>
        </vxe-column>
        <vxe-column title="手机号" width="120">
          <template #default="{row}">
            <el-text>-</el-text>
          </template>
        </vxe-column>
        <vxe-column title="邮箱" width="120">
          <template #default="{row}">
            <el-text>-</el-text>
          </template>
        </vxe-column>
      </vxe-table>


      <div ref="tableFooterRef" class="mt-1.5 flex shrink-0 justify-between items-end">
        <div class="flex items-center text-xs">
          <div class="flex items-center">
            <span>快捷操作：</span>
            <el-button
                color="#5861FE"
                size="small"
                :disabled="dataList.length === 0"
                type="primary"
                @click="handleSelectAll"
            >
              全部选中
            </el-button>
            <el-button
                color="#5861FE"
                size="small"
                :disabled="dataList.length === 0"
                @click="handleInputSelectNum"
            >输入勾选数量
            </el-button>
          </div>
          <span class="ml-4">已选 {{ displaySelectedCount }} 条</span>
          <span v-if="displaySelectedCount > 0" class="text-gray-400 cursor-pointer" @click="handleClearAll">（取消勾选）</span>
        </div>
        <pagination
            class="fle justify-end mt-1.5"
            :total="total"
            :current-page="pageCurrent"
            :page-size="pageSize"
            layout="total, sizes, prev, pager, next, jumper"
            @update:currentPage="handleUpdateCurrentPage"
            @update:pageSize="handleUpdateCurrentSize"
        />
      </div>
    </div>

    <div ref="actionFooterRef" class="w-full shrink-0">
      <el-button type="primary" v-if="displaySelectedCount > 0" :loading="selectLoading" @click="handleConfirm">确定筛选前[{{ displaySelectedCount }}] 条</el-button>
      <el-button v-else :loading="selectLoading" disabled type="info">确定筛选前[{{ displaySelectedCount }}] 条</el-button>
      <el-button plain @click="handleClose">取消</el-button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.tag-cell {
  width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.tag-cell__item {
  margin-right: 2px;
}

</style>
