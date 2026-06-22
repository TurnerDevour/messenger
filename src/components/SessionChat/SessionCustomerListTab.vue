<script setup lang="js">
import dayjs from "dayjs";
import {ElMessage} from "element-plus";
import {VxeColumn, VxeTable} from "vxe-table";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {getChannelPage} from "@/api/tenantInfo.js";
import {ArrowDown, Filter, InfoFilled} from "@element-plus/icons-vue";
import useTableHeight from "@/hooks/useTableHeight.js";
import {listAllTags} from "@/api/userTag.js";
import {getFansPage} from "@/api/fans.js";
import {staticFileUrl} from "@/utils/config.js";
import {useCustomerStore} from "@/store/modules/useCustomerStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import useQuickSelection from "@/hooks/useQuickSelection.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";

const props = defineProps({
  langList: {
    type: Object,
    default: () => ({
      sourceLanguages: {},
      targetLanguages: {},
    }),
  },
  fansType: {
    type: Number,
    default: 1,
  },
  lockOwnerToCurrentUser: {
    type: Boolean,
    default: false,
  },
  showOwnerFilter: {
    type: Boolean,
    default: false,
  },
  showOwnerColumn: {
    type: Boolean,
    default: false,
  },
  showAssignAction: {
    type: Boolean,
    default: false,
  },
  batchActionsMode: {
    type: String,
    default: 'buttons',
  },
  channelStatusMode: {
    type: String,
    default: 'messengerStatus',
  },
  setTagDialogComponent: {
    type: [Object, Function],
    required: true,
  },
  assignDialogComponent: {
    type: [Object, Function],
    default: null,
  },
  recordTabComponent: {
    type: [Object, Function],
    required: true,
  },
})

const tenantAccountStore = useTenantAccountStore()
const customerStore = useCustomerStore()
const {tableHeight} = useTableHeight()

const scrollToTop = ref(false)
const showMoreFilters = ref(false)
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [showMoreFilters], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 240,
})

const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300,
})

const channelType = ref('messenger')
const tagType1 = ref(1)
const tagType2 = ref(2)
const queryForm = ref({
  nickName: null,
  remarkName: null,
  channelId: null,
  owner: null,
  fansType: props.fansType,
  tagIds: [],
  notTagIds: [],
  lastChatTime: null,
  lastChatTimeEnd: null,
  createTime: null,
  createTimeEnd: null,
  lastActiveTime: null,
  lastActiveTimeEnd: null,
})

const tableRef = ref()
const dataList = ref([])
const total = ref(0)
const pageCurrent = ref(1)
const pageSize = ref(100)
const loading = ref(false)
const subAccountList = ref([])
const allTagList = ref([])
const channelList = ref([])
const setTagVisible = ref(false)
const associatedVisible = ref(false)
const showChatRecordDrawer = ref(false)

const resolvedOwner = computed(() => props.lockOwnerToCurrentUser ? tenantAccountStore.userInfo?.id : queryForm.value.owner)

const buildLanguageText = (item) => {
  const sourceLanguages = props.langList?.sourceLanguages || {}
  Object.keys(sourceLanguages).forEach(key => {
    if (key !== 'auto' && item.nativeLanguage === key) {
      item.langText = sourceLanguages[key]
    }
  })
  return item
}

const getCustomerList = async () => {
  loading.value = true
  try {
    const res = await getFansPage({
      ...queryForm.value,
      owner: resolvedOwner.value,
      fansType: props.fansType,
      current: pageCurrent.value,
      size: pageSize.value,
    })

    if (res.status === 0) {
      dataList.value = res.data.records.map(buildLanguageText)
      total.value = res.data.total
      await nextTick()
      await applyPageSelection()
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

const getSubAccountList = async () => {
  try {
    const res = await getSubAccountPageApi({page: {current: 1, size: 9999}})
    if (res.status === 0) {
      subAccountList.value = res.data.records
    }
  } catch (e) {
    console.log(e)
  }
}

const getTagList = async () => {
  try {
    const res = await listAllTags()
    allTagList.value = res.data
  } catch (e) {
    console.log(e)
  }
}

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

const {
  selectedList: multipleSelection,
  displaySelectedCount,
  selectedQueryCondition,
  selectionListForDialog,
  applyPageSelection,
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
  buildQuickQueryCondition: () => ({
    ...queryForm.value,
    fansType: props.fansType,
    tagIds: [...queryForm.value.tagIds],
    notTagIds: [...queryForm.value.notTagIds],
    channelType: channelType.value,
    owner: resolvedOwner.value,
  }),
})

const dateConversationRange = ref(null)
const handleConversationDateChange = (val) => {
  if (val) {
    queryForm.value.lastChatTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.lastChatTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
  } else {
    queryForm.value.lastChatTime = null
    queryForm.value.lastChatTimeEnd = null
  }
  getCustomerList()
}

const dateResponseRange = ref(null)
const handleResponseDateChange = (val) => {
  if (val) {
    queryForm.value.lastActiveTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.lastActiveTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
  } else {
    queryForm.value.lastActiveTime = null
    queryForm.value.lastActiveTimeEnd = null
  }
  getCustomerList()
}

const dateCreateTimeRange = ref(null)
const handleCreateTimeDateChange = (val) => {
  if (val) {
    queryForm.value.createTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00') || null
    queryForm.value.createTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59') || null
  } else {
    queryForm.value.createTime = null
    queryForm.value.createTimeEnd = null
  }
  getCustomerList()
}

const handleToggleMoreFilters = () => {
  showMoreFilters.value = !showMoreFilters.value
}

const handleFilterItemTransitionEnd = () => {
  refreshAvailableHeight()
}

const handleAddTag = () => {
  if (displaySelectedCount.value <= 0) {
    ElMessage.error('请先选择客户')
    return
  }
  setTagVisible.value = true
}

const emitSetTag = (val) => {
  setTagVisible.value = val
  if (!val) {
    handleClearAll()
  }
  scrollToTop.value = false
}

const handleAssociatedCS = () => {
  if (displaySelectedCount.value <= 0) {
    ElMessage.error('请先选择客户')
    return
  }
  associatedVisible.value = true
}

const emitAssign = (val) => {
  associatedVisible.value = val
  if (!val) {
    handleClearAll()
  }
  scrollToTop.value = false
}

const showChatRecord = (row) => {
  customerStore.setCustomerData(row)
  showChatRecordDrawer.value = true
}

const handleUpdateCurrentPage = async (val) => {
  pageCurrent.value = val
  await getCustomerList()
  scrollToTop.value = true
}

const handleUpdateCurrentSize = async (val) => {
  pageSize.value = val
  await getCustomerList()
  scrollToTop.value = true
}

const isChannelValid = (row) => {
  if (props.channelStatusMode === 'oauthStatus') {
    return row?.oauthStatus === 1
  }
  return row?.channelAccountsStatus?.messengerStatus === 1
}

const getDataList = () => {
  getCustomerList()
  getTagList()
  getChannelList()
  if (props.showOwnerFilter) {
    getSubAccountList()
  }
}

onMounted(() => {
  getDataList()
})

defineExpose({
  getDataList,
})
</script>

<template>
  <div>
    <div ref="pageControlsRef" class="relative">
      <el-form :model="queryForm" inline class="pr-24" @keyup.enter="getCustomerList">
        <el-form-item label="客户昵称：">
          <el-input
              v-model.trim="queryForm.nickName"
              placeholder="请输入"
              clearable
              style="width: 150px;"
              @clear="getCustomerList"
          />
        </el-form-item>

        <transition name="filter-item" @after-enter="handleFilterItemTransitionEnd" @after-leave="handleFilterItemTransitionEnd">
          <el-form-item v-if="showMoreFilters" label="备注名：">
            <el-input
                v-model.trim="queryForm.remarkName"
                placeholder="请输入"
                clearable
                style="width: 150px;"
                @clear="getCustomerList"
            />
          </el-form-item>
        </transition>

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
              v-model="queryForm.channelId"
              filterable
              placeholder="请选择"
              style="width: 230px;"
              clearable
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
                <span class="max-w-44 flex-1 truncate">{{ item.channelName }}</span>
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

        <el-form-item v-if="showOwnerFilter" label="接待客服：">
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

        <transition name="filter-item" @after-enter="handleFilterItemTransitionEnd" @after-leave="handleFilterItemTransitionEnd">
          <el-form-item v-if="showMoreFilters" label="标签：">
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
        </transition>

        <transition name="filter-item" @after-enter="handleFilterItemTransitionEnd" @after-leave="handleFilterItemTransitionEnd">
          <el-form-item v-if="showMoreFilters" label="最后沟通时间：">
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
        </transition>

        <transition name="filter-item" @after-enter="handleFilterItemTransitionEnd" @after-leave="handleFilterItemTransitionEnd">
          <el-form-item v-if="showMoreFilters" label="客户最后回复时间：">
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
        </transition>

        <transition name="filter-item" @after-enter="handleFilterItemTransitionEnd" @after-leave="handleFilterItemTransitionEnd">
          <el-form-item v-if="showMoreFilters" label="创建时间：">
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
        </transition>

        <el-form-item>
          <el-button class="mr-2" type="primary" @click="getCustomerList">搜索</el-button>

          <template v-if="showAssignAction && batchActionsMode === 'dropdown'">
            <el-dropdown>
              <el-button type="primary">
                <span>批量操作</span>
                <el-icon class="el-icon--right">
                  <ArrowDown/>
                </el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="handleAddTag">打标签</el-dropdown-item>
                  <el-dropdown-item @click="handleAssociatedCS">分配客服</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <template v-else>
            <el-button type="primary" @click="handleAddTag">批量打标签</el-button>
          </template>
        </el-form-item>
      </el-form>

      <el-button
          link
          class="absolute right-0 top-1 z-10 h-8 !px-2 font-medium"
          :class="showMoreFilters ? 'rounded bg-[#EEF0FF]' : ''"
          type="primary"
          @click="handleToggleMoreFilters"
      >
        <el-icon>
          <Filter/>
        </el-icon>
        <span>{{ showMoreFilters ? '收起筛选' : '更多筛选' }}</span>
        <el-icon class="ml-1 transition-transform duration-200" :class="showMoreFilters ? 'rotate-180' : ''">
          <ArrowDown/>
        </el-icon>
      </el-button>
    </div>

    <div ref="tableWrapperRef">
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
        <vxe-column type="checkbox" width="55" fixed="left"/>
        <vxe-column title="序号" type="seq" width="50" fixed="left"/>
        <vxe-column fixed title="客户昵称" min-width="240">
          <template #default="{row}">
            <div class="flex items-center">
              <div class="flex items-center flex-1">
                <div class="flex items-center">
                  <el-image class="w-6 h-6 rounded-full mr-1" :src="staticFileUrl + row.avatar" alt="">
                    <template #error>
                      <img class="w-6 h-6 rounded-full mr-1" src="@/assets/images/avatar.png" alt=""/>
                    </template>
                  </el-image>
                </div>

                <div class="flex items-center ml-2 cursor-pointer text-[#5861FE]" @click="showChatRecord(row)">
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
        <vxe-column field="remarkName" title="备注名" min-width="150">
          <template #default="{row}">
            <el-text v-if="row.remarkName">{{ row.remarkName }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="channelType" title="社媒平台" min-width="120">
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
                <el-tag :type="isChannelValid(row) ? 'success' : 'info'">{{ isChannelValid(row) ? '有效' : '无效' }}</el-tag>
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column v-if="showOwnerColumn" field="employeeName" title="接待客服" min-width="120">
          <template #default="{row}">
            <el-text v-if="row.employeeName">{{ row.employeeName }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="tags" title="标签" min-width="230">
          <template #default="{ row }">
            <el-tag
                v-for="tag in row.tags"
                :key="tag"
                type="primary"
                size="small"
                style="margin-right: 2px"
            >
              {{ tag.tagText }}
            </el-tag>
          </template>
        </vxe-column>
        <vxe-column field="lastChatTime" title="最后沟通时间" min-width="180">
          <template #default="{row}">
            <el-text v-if="row.lastChatTime">{{ row.lastChatTime }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="lastActiveTime" title="客户最后回复时间" min-width="180">
          <template #default="{row}">
            <el-text v-if="row.lastActiveTime">{{ row.lastActiveTime }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="lang" title="客户语言" min-width="120">
          <template #default="{row}">
            <el-text v-if="row.langText" truncated>{{ row.langText }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column field="createTime" title="创建时间" min-width="180">
          <template #default="{row}">
            <el-text v-if="row.createTime" truncated>{{ row.createTime }}</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column min-width="200">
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
        <vxe-column min-width="100">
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
            <el-text v-if="row.gender === 'male'">男</el-text>
            <el-text v-else-if="row.gender === 'female'">女</el-text>
            <el-text v-else>-</el-text>
          </template>
        </vxe-column>
        <vxe-column min-width="100">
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
          <template #default>
            <el-text>-</el-text>
          </template>
        </vxe-column>
        <vxe-column title="手机号" min-width="120">
          <template #default>
            <el-text>-</el-text>
          </template>
        </vxe-column>
        <vxe-column title="邮箱" min-width="120">
          <template #default>
            <el-text>-</el-text>
          </template>
        </vxe-column>

        <template #tooltip="{ row, column }">
          <div>
            <div v-if="column.field === 'tags'">
              {{ row[column.field].map(tag => tag.tagText).join(', ') }}
            </div>
            <div v-else>{{ row[column.field] }}</div>
          </div>
        </template>
      </vxe-table>

      <div ref="tableFooterRef" class="flex justify-between items-end mt-3">
        <div class="flex items-center text-xs">
          <div class="flex items-center">
            <span>快捷操作：</span>
            <el-button
                size="small"
                :disabled="dataList.length === 0"
                type="primary"
                @click="handleSelectAll"
            >
              全部选中
            </el-button>
            <el-button
                type="primary"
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
            class="fle justify-end"
            :total="total"
            :current-page="pageCurrent"
            :page-size="pageSize"
            layout="total, sizes, prev, pager, next, jumper"
            @update:currentPage="handleUpdateCurrentPage"
            @update:pageSize="handleUpdateCurrentSize"
        />
      </div>
    </div>

    <component
        :is="setTagDialogComponent"
        :set-tag-visible="setTagVisible"
        :checked-customer-list="multipleSelection"
        :selected-count="displaySelectedCount"
        :query-condition="selectedQueryCondition"
        @update:set-tag-visible="emitSetTag"
        @refresh="getCustomerList"
    />

    <component
        v-if="showAssignAction && assignDialogComponent"
        :is="assignDialogComponent"
        :assign-session-visible="associatedVisible"
        :selection-list="selectionListForDialog"
        :selected-count="displaySelectedCount"
        :query-condition="selectedQueryCondition"
        @update:assign-session-visible="emitAssign"
        @refresh="getCustomerList"
    />

    <component
        :is="recordTabComponent"
        :drawer="showChatRecordDrawer"
        @update:drawer="showChatRecordDrawer = $event"
    />
  </div>
</template>

<style scoped lang="scss">
.filter-item-enter-active,
.filter-item-leave-active {
  transition: opacity 0.24s ease, transform 0.24s ease;
}

.filter-item-enter-from,
.filter-item-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>

