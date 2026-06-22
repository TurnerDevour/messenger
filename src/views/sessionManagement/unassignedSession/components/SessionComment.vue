<script setup lang="js">
import dayjs from "dayjs";
import {ElMessage} from "element-plus";
import {VxeColumn, VxeTable} from "vxe-table";
import {getAllSessionPage} from "@/api/fans.js";
import {staticFileUrl} from "@/utils/config.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import useQuickSelection from "@/hooks/useQuickSelection.js";
import {getChannelPage, getTenantInfo} from "@/api/tenantInfo.js";
import EnableAutoAssignDialog from "@/views/sessionManagement/unassignedSession/dialog/EnableAutoAssignDialog.vue";
import AssignSessionDialog from "@/views/sessionManagement/unassignedSession/dialog/AssignSessionDialog.vue";
import AssociatedDrawer from "@/views/sessionManagement/unassignedSession/drawer/AssociatedDrawer.vue";

const {tableHeight} = useTableHeight();
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 220,
})
const scrollToTop = ref(true)
const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300
})

const tableRef = ref()
const loading = ref(false)
const dataList = ref([])
const pageCurrent = ref(1)
const pageSize = ref(100)
const total = ref(0)
const dateCreateTimeRange = ref(null)
const queryForm = ref({
  nickName: null, // 客户昵称
  fansOwner: -1, // 未分配
  source: null, // 会话来源 1同步联系人 || 2新粉丝
  fansType: 3, // 粉丝类型 1粉丝 || 3评论
  oauthStatus: null, // 授权状态 0-无授权/1-有授权
  channelId: null, // 渠道ID
  createTime: null, // 创建时间
  createTimeEnd: null, // 创建时间结束
  channelType: 'messenger', // 渠道类型 messenger|| instagram
})
const getUnAssociatedSessionDataList = async () => {
  try {
    loading.value = true
    const res = await getAllSessionPage({
      current: pageCurrent.value,
      size: pageSize.value,
      ...queryForm.value,
    })
    if (res.status === 0) {
      loading.value = false
      dataList.value = res.data.records
      total.value = res.data.total
      await nextTick()
      await applyPageSelection()
    }
  } catch (e) {
    loading.value = false
  }
}

// 获取租户信息
const tenantData = ref(null)
const getTenantData = async () => {
  const res = await getTenantInfo()
  if (res.status === 0) {
    tenantData.value = res.data
  }
}

// 获取社媒账号列表
const channelList = ref([])
const getChannelList = async () => {
  try {
    const res = await getChannelPage({
      current: 1,
      size: 9999,
      channelType: queryForm.value.channelType,
    })
    if (res.status === 0) {
      channelList.value = res.data.records
    }
  } catch (e) {
    console.log(e)
  }
}

// 打开自动分配弹窗
const enableAutoAssignVisible = ref(false)
const handleAutoAssign = () => {
  enableAutoAssignVisible.value = true
}

// 打开关联账号弹窗
const associatedVisible = ref(false)
const handleAssociated = () => {
  associatedVisible.value = true
}

const handleCreateTimeDateChange = (val) => {
  if (val) {
    queryForm.value.createTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00') || null
    queryForm.value.createTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59') || null

    getUnAssociatedSessionDataList()
  } else {
    queryForm.value.createTime = null
    queryForm.value.createTimeEnd = null

    getUnAssociatedSessionDataList()
  }
}

const handleChanelTypeChange = () => {
  queryForm.value.channelId = null
  getChannelList()
  getUnAssociatedSessionDataList()
}

// 手动分配会话
const assignSessionVisible = ref(false)
const handleAssignSession = () => {
  if (displaySelectedCount.value === 0) {
    return ElMessage.error('请选择要分配的会话')
  }
  assignSessionVisible.value = true
}
const closeAssignSessionDialog = (val) => {
  assignSessionVisible.value = val
  handleClearAll()
  scrollToTop.value = false
}

// 选择项
const {
  displaySelectedCount,
  selectionListForDialog,
  selectedQueryCondition,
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
  keyField: 'id',
  buildQuickQueryCondition: () => ({
    ...queryForm.value,
  }),
})


const refreshData = () => {
  getUnAssociatedSessionDataList()
  scrollToTop.value = false
}


// 更新当前页
const handleUpdateCurrentPage = async (val) => {
  pageCurrent.value = val
  await getUnAssociatedSessionDataList()
  scrollToTop.value = true
}
// 更新每页条数
const handleUpdatePageSize = async (val) => {
  pageSize.value = val
  pageCurrent.value = 1
  await getUnAssociatedSessionDataList()
  scrollToTop.value = true
}

const getDataList = () => {
  getTenantData()
  getChannelList()
  getUnAssociatedSessionDataList()
}

onMounted(() => {
  getDataList()
})

defineExpose({
  getDataList
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div>
      <div ref="pageControlsRef">
        <el-form :model="queryForm" inline class="filter-form" @keyup.enter="getUnAssociatedSessionDataList">
        <el-form-item label="客户昵称">
          <el-input
              v-model="queryForm.nickName"
              placeholder="请输入"
              style="width: 150px;"
              clearable
              @clear="getUnAssociatedSessionDataList"
          />
        </el-form-item>
        <el-form-item label="会话来源">
          <el-select
              v-model="queryForm.source"
              placeholder="请选择"
              style="width: 150px;"
              clearable
              @change="getUnAssociatedSessionDataList"
          >
            <el-option label="同步联系人" :value="1"/>
            <el-option label="新粉丝" :value="2"/>
          </el-select>
        </el-form-item>
        <el-form-item label="授权状态">
          <el-select
              v-model="queryForm.oauthStatus"
              placeholder="请选择"
              style="width: 150px;"
              clearable
              @change="getUnAssociatedSessionDataList"
          >
            <el-option label="无效" :value="0"/>
            <el-option label="有效" :value="1"/>
          </el-select>
        </el-form-item>
        <el-form-item label="社媒账号">
          <el-select
              v-model="queryForm.channelType"
              placeholder="请选择"
              style="width: 120px;"
              @change="handleChanelTypeChange"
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
              @change="getUnAssociatedSessionDataList"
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
        <el-form-item label="创建时间">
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
            <el-button type="primary" @click="getUnAssociatedSessionDataList">查询</el-button>
            <el-button type="primary" @click="handleAssignSession">手动分配会话</el-button>
          </el-form-item>
        </el-form>

        <div class="flex items-center w-full h-10 bg-[#F9F9F9] text-sm px-6 rounded">
        <div class="flex items-center">
          <div class="w-6 h-6 bg-white rounded-full flex items-center justify-center mr-2">
            <svg-icon icon-class="level" size="12"/>
          </div>
          <el-text>自动分配：</el-text>
          <el-link v-if="tenantData?.sessionAllocType === 2" underline="always" type="success" class="ml-1" @click="handleAutoAssign">已开启</el-link>
          <el-link v-else-if="tenantData?.sessionAllocType === 1" underline="always" type="info" class="ml-1" @click="handleAutoAssign">未开启</el-link>
        </div>
        <div class="flex items-center ml-10">
          <div class="w-6 h-6 bg-white rounded-full flex items-center justify-center mr-2">
            <svg-icon icon-class="link" size="12"/>
          </div>
          <el-text>关联账号：</el-text>
          <el-link v-if="tenantData?.associatedEnable" underline="always" type="success" class="ml-1" @click="handleAssociated">已开启</el-link>
          <el-link v-else underline="always" type="info" class="ml-1" @click="handleAssociated">未开启</el-link>
        </div>
        </div>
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
            :row-config="{isHover: true, keyField: 'id'}"
            :column-config="{resizable: true}"
            :virtual-y-config="{enabled: true, gt: 50, scrollToTopOnChange: scrollToTop}"
            :tooltip-config="tooltipConfig"
            @checkbox-change="handleSelectionChange"
            @checkbox-all="handleSelectionAllChange"
            style="width: 100%"
        >
        <vxe-column type="checkbox" width="55" fixed="left"/>
        <vxe-column title="序号" type="seq" width="80" fixed="left"/>
        <vxe-column title="客户昵称" width="240" :show-overflow="false">
          <template #default="{row}">
            <div class="flex items-center">
              <div class="flex items-center flex-1">
                <div class="flex items-center">
                  <el-image
                      class="w-6 h-6 rounded-full mr-2"
                      :src="staticFileUrl+row.avatar"
                      alt=""
                  >
                    <template #error>
                      <img class="w-6 h-6 rounded-full mr-2" src="@/assets/images/avatar.png" alt=""/>
                    </template>
                  </el-image>
                </div>
                <OverflowTooltip
                    :text="row.nickName"
                    :use-cell-width="true"
                    :offset="row?.duplicateFanStatus === 1 ? 100 : 56"
                    placement="top"
                />
              </div>

              <div v-if="row?.duplicateFanStatus === 1" class="text-stone-500 text-xs mr-1">
                <span class="p-0.5 border border-stone-400 rounded">重粉</span>
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column title="会话来源" width="140">
          <template #default="{row}">
            <el-text v-if="row.source === 1">同步联系人</el-text>
            <el-text v-else-if="row.source === 2">新粉丝</el-text>
          </template>
        </vxe-column>
        <vxe-column title="社媒账号">
          <template #default="{row}">
            <div class="flex items-center">
              <span class="text-left truncate flex-1">{{ row.channelName }}</span>
              <el-tag type="info" v-if="row.oauthStatus === 0">无效</el-tag>
              <el-tag type="success" v-else>有效</el-tag>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="createTime" title="创建时间" width="180"/>
        <vxe-column field="remark" title="社媒渠道" width="80">
          <template #default="{row}">
            <div v-if="row.channelType === 'instagram'" class="flex items-center justify-center">
              <img class="w-4 h-4" src="@/assets/images/instagram.png" alt=""/>
            </div>
            <div v-else-if="row.channelType === 'messenger'" class="flex items-center justify-center">
              <img class="w-4 h-4" src="@/assets/images/messenger.png" alt=""/>
            </div>
          </template>
        </vxe-column>
        </vxe-table>
      </div>

      <div ref="tableFooterRef" class="flex justify-between items-end">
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
            :page-sizes="[20,50,100,300,500]"
            layout="total, prev, pager, next, sizes, jumper"
            @update:currentPage="handleUpdateCurrentPage"
            @update:pageSize="handleUpdatePageSize"
        />
      </div>
    </div>

    <EnableAutoAssignDialog
        :autoAssignVisible="enableAutoAssignVisible"
        :info="tenantData"
        @update:autoAssignVisible="enableAutoAssignVisible=$event"
        @refreshData="getTenantData"
    />

    <AssignSessionDialog
        :selection-list="selectionListForDialog"
        :selected-count="displaySelectedCount"
        :query-condition="selectedQueryCondition"
        :assign-session-visible="assignSessionVisible"
        @update:assignSessionVisible="closeAssignSessionDialog"
        @refreshData="refreshData"
    />

    <AssociatedDrawer
        :fans-type="3"
        :drawer="associatedVisible"
        :tenant-data="tenantData"
        @update:drawer="associatedVisible=$event"
        @refreshData="getTenantData"
    />
  </div>
</template>
