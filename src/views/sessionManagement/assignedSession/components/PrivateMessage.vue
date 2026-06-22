<script setup lang="js">
import dayjs from "dayjs";
import {ElMessage} from "element-plus";
import {getAllSessionPage} from "@/api/fans.js";
import {getChannelPage} from "@/api/tenantInfo.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import AssignSessionDialog from "../dialog/AssignSessionDialog.vue";
import ServiceRecordDialog from "../../../../components/ServiceRecordDialog/ServiceRecordDialog.vue";
import {VxeColumn, VxeTable} from 'vxe-table'
import {staticFileUrl} from "@/utils/config.js";
import useQuickSelection from "@/hooks/useQuickSelection.js";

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

const scrollToTop = ref(false)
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
  fansOwner: 0, // 已分配
  fansType: 1, // 粉丝类型 1粉丝 || 3评论
  source: null, // 会话来源 1同步联系人 || 2新粉丝
  oauthStatus: null, // 授权状态 0-无授权/1-有授权
  channelId: null, // 渠道ID
  createTime: null, // 创建时间
  createTimeEnd: null, // 创建时间结束
  channelType: 'messenger', // 渠道类型 messenger|| instagram
})
const getAssociatedSessionDataList = async () => {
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
      channelType: queryForm.value.channelType,
    })
    if (res.status === 0) {
      channelList.value = res.data.records
    }
  } catch (e) {
    console.log(e)
  }
}

const handleCreateTimeDateChange = (val) => {
  if (val) {
    queryForm.value.createTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00') || null
    queryForm.value.createTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59') || null

    getAssociatedSessionDataList()
  } else {
    queryForm.value.createTime = null
    queryForm.value.createTimeEnd = null

    getAssociatedSessionDataList()
  }
}

const accountId = ref(null)
const handleSelectAccountChange = (val) => {
  accountId.value = val
  queryForm.value.fansOwner = accountId.value || 0

  getAssociatedSessionDataList()
}

const handleChanelTypeChange = () => {
  queryForm.value.channelId = null
  getChannelList()
  getAssociatedSessionDataList()
}

// 服务记录
const recordVisible = ref(false)
const recordInfo = ref(null)
const handleRecord = (row) => {
  recordVisible.value = true
  recordInfo.value = row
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

// 更新当前页
const handleUpdateCurrentPage = async (val) => {
  pageCurrent.value = val
  await getAssociatedSessionDataList()
  scrollToTop.value = true
}

// 更新每页条数
const handleUpdatePageSize = async (val) => {
  pageSize.value = val
  pageCurrent.value = 1
  await getAssociatedSessionDataList()
  scrollToTop.value = true
}
defineExpose({
  getAssociatedSessionDataList
})

onMounted(() => {
  getSubAccountList()
  getChannelList()
  getAssociatedSessionDataList()
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div>
      <div ref="pageControlsRef">
        <el-form :model="queryForm" inline @keyup.enter="getAssociatedSessionDataList">
          <el-form-item label="客户昵称">
            <el-input
                v-model.trim="queryForm.nickName"
                placeholder="请输入"
                style="width: 150px;"
                clearable
                @clear="getAssociatedSessionDataList"
            />
          </el-form-item>
          <el-form-item label="会话来源">
            <el-select
                v-model="queryForm.source"
                placeholder="请选择"
                style="width: 150px;"
                clearable
                @change="getAssociatedSessionDataList"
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
                @change="getAssociatedSessionDataList"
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
                @change="getAssociatedSessionDataList"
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
          <el-form-item label="所属客服">
            <el-select
                v-model="accountId"
                placeholder="请选择"
                clearable
                style="width: 150px;"
                @change="handleSelectAccountChange"
            >
              <el-option
                  v-for="item in subAccountList"
                  :key="item.id"
                  :label="item.employeeName"
                  :value="item.id"
              />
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
            <el-button color="#5861FE" @click="getAssociatedSessionDataList">查询</el-button>
            <el-button color="#5861FE" @click="handleAssignSession">重新分配会话</el-button>
          </el-form-item>
        </el-form>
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
          <vxe-column title="社媒账号" min-width="500" :show-overflow="false">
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
                  <el-tag type="info" v-if="row.oauthStatus === 0">无效</el-tag>
                  <el-tag type="success" v-else>有效</el-tag>
                </div>
              </div>
            </template>
          </vxe-column>
          <vxe-column field="employeeName" title="所属客服" width="120"/>
          <vxe-column field="allocationDate" title="分配时间" width="180"/>
          <vxe-column title="说明" width="180">
            <template #default="{row}">
              <el-text v-if="row.allocationType===1" type="info">{{ row.operatorName }}-手动分配</el-text>
              <el-text v-if="row.allocationType===2" type="info">系统-自动分配</el-text>
              <el-text v-if="row.allocationType===3" type="info">关联账号-自动分配</el-text>
              <el-text v-if="row.allocationType===4" type="info">{{ row.operatorName }}-会话转移</el-text>
            </template>
          </vxe-column>
          <vxe-column field="createTime" title="创建时间" width="180"/>
          <vxe-column field="channelType" title="社媒渠道" width="80">
            <template #default="{row}">
              <div v-if="row.channelType === 'instagram'" class="flex items-center justify-center">
                <img class="w-4 h-4" src="@/assets/images/instagram.png" alt=""/>
              </div>
              <div v-else-if="row.channelType === 'messenger'" class="flex items-center justify-center">
                <img class="w-4 h-4" src="@/assets/images/messenger3.png" alt=""/>
              </div>
            </template>
          </vxe-column>
          <vxe-column fixed="right" title="操作" width="100">
            <template #default="{row}">
              <el-link type="primary" underline="never" @click="handleRecord(row)">分配记录</el-link>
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
            class="flex justify-end mt-1.5"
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

    <AssignSessionDialog
        :selection-list="selectionListForDialog"
        :selected-count="displaySelectedCount"
        :query-condition="selectedQueryCondition"
        :assign-session-visible="assignSessionVisible"
        @update:assignSessionVisible="closeAssignSessionDialog"
        @refreshData="getAssociatedSessionDataList"
    />

    <ServiceRecordDialog
        :record-visible="recordVisible"
        :record-data="recordInfo"
        @update:recordVisible="recordVisible = $event"
    />
  </div>
</template>
