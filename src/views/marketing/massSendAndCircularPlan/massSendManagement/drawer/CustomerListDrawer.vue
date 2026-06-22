<script setup>
import dayjs from "dayjs";
import {confirmSelection, getFansPage} from "@/api/fans.js";
import {getChannelPage} from "@/api/tenantInfo.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {InfoFilled} from "@element-plus/icons-vue";
import {listAllTags} from "@/api/userTag.js";
import {staticFileUrl} from "@/utils/config.js";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";
import {VxeColumn, VxeTable} from "vxe-table";
import useQuickSelection from "@/hooks/useQuickSelection.js";

const props = defineProps({
  drawer: Boolean,
  channelType: String,
  recipientType: {
    type: Number,
    default: 1,
  },
  recipientIds: {
    type: Array,
    default: () => [],
  },
  fanQueryCondition: {
    type: Object,
    default: null,
  },
  fanQueryLimit: {
    type: Number,
    default: 0,
  },
})
const emit = defineEmits(['update:customerListDrawerVisible', 'batchDataList', 'cancelDataList'])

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
const translateStore = useTranslateStore()
const scrollToTop = ref(false)
let drawerHeightRefreshTimer = null
const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300
})
const refreshDrawerTableHeight = async () => {
  await nextTick()
  await refreshAvailableHeight()

  clearTimeout(drawerHeightRefreshTimer)
  drawerHeightRefreshTimer = setTimeout(() => {
    refreshAvailableHeight()
  }, 320)
}

const createDefaultQueryForm = () => ({
  nickName: null, // 客户昵称
  remarkName: null, // 备注名称
  owner: null, // 接待客服
  fansType: 1, // 客户类型 1-私信 3-评论
  channelIds: [], // 社媒账号ID集合
  channelType: props.channelType || null, // 社媒平台
  tagIds: [], // 标签ID集合
  notTagIds: [], // 排除标签ID集合
  lastChatTime: null, // 最后会话时间-开始
  lastChatTimeEnd: null, // 最后会话时间-结束
  lastActiveTime: null, // 客户最后回复时间-开始
  lastActiveTimeEnd: null, // 客户最后回复时间-结束
  messengerStatus: 1, // 1-有效 0-无效
})
const queryForm = ref(createDefaultQueryForm())
const tableRef = ref()
const tagType1 = ref(1) // 标签类型 1-值包含 2-值不包含
const tagType2 = ref(2) // 标签类型 1-值包含 2-值不包含
const dataList = ref([])
const total = ref(0)
const pageCurrent = ref(1)
const pageSize = ref(100)
const loading = ref(false)
const buildFanQueryCondition = () => {
  return {
    ...queryForm.value,
    channelIds: [...queryForm.value.channelIds],
    tagIds: [...queryForm.value.tagIds],
    notTagIds: [...queryForm.value.notTagIds],
    channelType: props.channelType || queryForm.value.channelType || null,
  }
}
const {
  selectedList: multiplySelectedList,
  isQuickSelectMode,
  isAllSelectedDisplay,
  manualSelectedCount,
  displaySelectedCount,
  selectedIds,
  resetSelectionState,
  applyPageSelection,
  selectCurrentPageRows,
  handleSelectAll,
  handleInputSelectNum,
  handleClearAll,
  handleSelectionChange,
  handleSelectionAllChange,
} = useQuickSelection({
  tableRef,
  dataList,
  total,
  keyField: 'sessionId',
  buildQuickQueryCondition: buildFanQueryCondition,
})
const selectedRecipientType = computed(() => isQuickSelectMode.value ? 3 : 1)
// 获取客户列表
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getFansPage({
      ...queryForm.value,
      current: pageCurrent.value,
      size: pageSize.value,
    })
    if (res.status === 0) {
      dataList.value = res.data.records.map(item => {
        Object.keys(langList.value.sourceLanguages).forEach(key => {
          if (key !== 'auto' && item.nativeLanguage === key) {
            item.langText = langList.value.sourceLanguages[key]
          }
        })
        return item
      })
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
    await nextTick()
    await applyPageSelection()
    await refreshDrawerTableHeight()
  }
}

const langList = computed(() => translateStore.langList)

// 获取客服账号列表 id
const subAccountList = ref([])
const getSubAccountList = async () => {
  const res = await getSubAccountPageApi({page: {current: 1, size: 9999}})
  if (res.status === 0) {
    subAccountList.value = res.data.records
  }
}

// 获取社媒账号列表
const channelList = ref([])
const getChannelList = async () => {
  try {
    const res = await getChannelPage({
      current: 1,
      size: 9999,
    })
    if (res.status === 0) {
      channelList.value = res.data.records
    }
  } catch (e) {
    console.log(e)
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

const dateConversationRange = ref(null)
const handleConversationDateChange = (val) => {
  if (val) {
    queryForm.value.lastChatTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00') || null
    queryForm.value.lastChatTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59') || null
    getDataList()
  } else {
    queryForm.value.lastChatTime = null
    queryForm.value.lastChatTimeEnd = null
    getDataList()
  }
}

const dateResponseRange = ref(null)
const handleResponseDateChange = (val) => {
  if (val) {
    queryForm.value.lastActiveTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00') || null
    queryForm.value.lastActiveTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59') || null
    getDataList()
  } else {
    queryForm.value.lastActiveTime = null
    queryForm.value.lastActiveTimeEnd = null
    getDataList()
  }
}

// 分页变化
const handleUpdateCurrentPage = async (val) => {
  pageCurrent.value = val
  await getDataList()
  scrollToTop.value = true
}

// 重置搜索条件
const resetField = () => {
  queryForm.value = createDefaultQueryForm()
  dateConversationRange.value = null
  dateResponseRange.value = null
  resetSelectionState()
  pageCurrent.value = 1
  getDataList()
}

const handleClose = () => {
  queryForm.value = createDefaultQueryForm()
  dateConversationRange.value = null
  dateResponseRange.value = null
  resetSelectionState()
  pageCurrent.value = 1
  emit('update:customerListDrawerVisible', false)
}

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
      selectedCustomerTotalCount.value = res.data?.count
    }
  } catch (e) {
    console.log(e)
  } finally {
    selectLoading.value = false
  }
}

const handleConfirm = async () => {
  if (selectedRecipientType.value === 3) {
    await getSelectionList()
    emit('batchDataList', {
      recipientType: 3,
      customerList: selectedChannelIds.value,
      selectedCustomerTotalCount: selectedCustomerTotalCount.value,
      fanQueryCondition: buildFanQueryCondition(),
      fanQueryLimit: displaySelectedCount.value,
    })
    handleClose()
    return
  }

  emit('batchDataList', {
    recipientType: 1,
    customerList: [...multiplySelectedList.value],
    fanQueryCondition: null,
    fanQueryLimit: 0,
  })
  handleClose()
}


watch(() => props.drawer, async (newVal) => {
  if (newVal) {
    await refreshDrawerTableHeight()
    queryForm.value = createDefaultQueryForm()
    resetSelectionState()
    pageCurrent.value = 1
    dateConversationRange.value = null
    dateResponseRange.value = null

    if (props.recipientType === 3 && props.fanQueryCondition) {
      queryForm.value = {
        ...createDefaultQueryForm(),
        ...props.fanQueryCondition,
        channelIds: [...(props.fanQueryCondition.channelIds || [])],
        tagIds: [...(props.fanQueryCondition.tagIds || [])],
        notTagIds: [...(props.fanQueryCondition.notTagIds || [])],
        channelType: props.channelType || props.fanQueryCondition.channelType || null,
      }
      if (queryForm.value.lastChatTime && queryForm.value.lastChatTimeEnd) {
        dateConversationRange.value = [queryForm.value.lastChatTime, queryForm.value.lastChatTimeEnd]
      }
      if (queryForm.value.lastActiveTime && queryForm.value.lastActiveTimeEnd) {
        dateResponseRange.value = [queryForm.value.lastActiveTime, queryForm.value.lastActiveTimeEnd]
      }
    }

    await getDataList()
    await getSubAccountList()
    await getChannelList()
    await getTagList()

    if (props.recipientType === 3 && props.fanQueryLimit > 0) {
      if (props.fanQueryLimit >= total.value) {
        isAllSelectedDisplay.value = true
        manualSelectedCount.value = null
      } else {
        isAllSelectedDisplay.value = false
        manualSelectedCount.value = props.fanQueryLimit
      }
      await selectCurrentPageRows()
      return
    }

    if (props.recipientIds.length > 0) {
      selectedIds.value = new Set(props.recipientIds)
      await nextTick()
      await applyPageSelection()
    }
  } else {
    clearTimeout(drawerHeightRefreshTimer)
  }
})

onBeforeUnmount(() => {
  clearTimeout(drawerHeightRefreshTimer)
})
</script>

<template>
  <CustomDrawer
      :model-value="drawer"
      :with-header="true"
      :show-close-icon="false"
      :show-footer="false"
      title="筛选客户"
      size="80%"
      @close="handleClose"
      @confirm="handleConfirm"
      :destroy-on-close="true"
  >
    <div class="flex w-full h-full min-h-0 flex-col p-4">
      <div ref="pageControlsRef">
        <el-form :model="queryForm" inline @keyup.enter="getDataList">
          <el-form-item label="客户昵称：">
            <el-input
                v-model="queryForm.nickName"
                placeholder="请输入"
                clearable
                style="width: 150px;"
                @clear="getDataList"
            />
          </el-form-item>
          <el-form-item label="备注名：">
            <el-input
                v-model="queryForm.remarkName"
                placeholder="请输入"
                clearable
                style="width: 150px;"
                @clear="getDataList"
            />
          </el-form-item>
          <el-form-item label="社媒账号状态：">
            <el-select v-model="queryForm.messengerStatus" placeholder="请选择" style="width: 80px" @change="getDataList">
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
                @change="getDataList"
            >
              <el-option
                  v-for="item in subAccountList"
                  :key="item.id"
                  :label="item.employeeName"
                  :value="item.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="社媒账号：">
            <el-select
                v-model="queryForm.channelIds"
                filterable
                placeholder="请选择"
                style="width: 230px;"
                clearable
                multiple
                collapse-tags
                @change="getDataList"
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
                  @change="getDataList"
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
                  @change="getDataList"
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
          <el-form-item>
            <div class="flex flex-1 w-full">
              <el-button class="mr-2" dark color="#5861FE" @click="getDataList">搜索</el-button>
            </div>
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
          <vxe-column type="seq" title="序号" width="55" fixed="left"/>
          <vxe-column title="客户昵称" min-width="240" fixed="left">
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

                  <div class="flex items-center ml-2">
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
          <vxe-column field="remarkName" title="备注名" min-width="150"/>
          <vxe-column field="fansTyp" title="类型" width="80">
            <template #default="{row}">
              <div v-if="row.fansType === 1">私信</div>
              <div v-else-if="row.fansType === 3">评论</div>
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
              <el-text v-if="row.employeeName" truncated>{{ row.employeeName }}</el-text>
              <el-text v-else>-</el-text>
            </template>
          </vxe-column>
          <vxe-column field="tags" title="标签" width="200" :show-overflow="false">
            <template #default="{ row }">
              <div class="space-x-1 truncate">
                <el-tag
                    v-for="tag in row.tags"
                    :key="tag"
                    class="tag-item"
                    type="primary"
                    size="small"
                >
                  {{ tag.tagText }}
                </el-tag>
              </div>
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
      </div>

      <div ref="tableFooterRef" class="mt-1.5 flex shrink-0 justify-between items-end">
        <div class="flex items-center text-xs">
          <div class="flex items-center">
            <span>快捷操作：</span>
            <el-button
                color="#5861FE"
                size="small"
                :disabled="dataList.length === 0"
                @click="handleSelectAll"
            >全部选中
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
            class="flex items-center justify-end mt-2.5"
            :total="total"
            :current-page="pageCurrent"
            :page-size="pageSize"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>

      <div ref="actionFooterRef" class="mt-3 shrink-0 bg-white">
        <el-button type="primary" v-if="displaySelectedCount > 0" :loading="selectLoading" @click="handleConfirm">确定筛选前[{{ displaySelectedCount }}] 条</el-button>
        <el-button v-else :loading="selectLoading" disabled type="info">确定筛选前[{{ displaySelectedCount }}] 条</el-button>
        <el-button plain @click="handleClose">取消</el-button>
      </div>
    </div>
  </CustomDrawer>
</template>