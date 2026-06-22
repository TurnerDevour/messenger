<script setup lang="js">
import {assignSession, getAllSessionPage} from "@/api/fans.js";
import dayjs from "dayjs";
import {getChannelPage, getTenantInfo} from "@/api/tenantInfo.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {ElMessage, ElMessageBox} from "element-plus";
import {VxeColumn, VxeTable} from "vxe-table";
import ConversationRecord from "../../drawer/ConversationRecord.vue";
import {useClaimConversationStore} from "@/store/modules/useClaimConversationStore.js";
import emitter from "@/hooks/useEventBus.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {UPDATE_RECEIVE_SESSION_LIST} from "@/utils/EventConfig.js";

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
const tenantAccountStore = useTenantAccountStore()
const claimConversationStore = useClaimConversationStore();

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
  oauthStatus: 1, // 授权状态 0-无授权/1-有授权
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


const handleCreateTimeDateChange = (val) => {
  if (val) {
    queryForm.value.createTime = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.createTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')

    getUnAssociatedSessionDataList()
  } else {
    queryForm.value.createTime = null
    queryForm.value.createTimeEnd = null

    getUnAssociatedSessionDataList()
  }
}

// 选择项
const multipleSelection = ref([])
const handleSelectionChange = () => {
  const $table = tableRef.value
  if ($table) {
    const records = $table.getCheckboxRecords()
    multipleSelection.value = records.map(item => item.id)
  }
}
const handleSelectionAllChange = () => {
  const $table = tableRef.value
  if ($table) {
    const records = $table.getCheckboxRecords()
    multipleSelection.value = records.map(item => item.id)
  }
}

// 领取会话
const showConversationRecordDrawer = ref(false)
const handleClaimConversation = (row) => {
  if (tenantAccountStore.userInfo?.workStatus === 0) {
    ElMessage.error('当前值班状态为 [离线]，请先切换成 [在线] 后再领取。')
    return
  }

  claimConversationStore.setClaimConversationData(row)
  showConversationRecordDrawer.value = true
}

// 批量领取会话
const handleAssignSession = () => {
  if (multipleSelection.value.length === 0) {
    ElMessage.error('请选择要领取的会话')
    return
  }

  ElMessageBox({
    title: '批量领取会话',
    showCancelButton: true,
    message: h('div', null, [
      h('span', '是否确认领取已选择的'),
      h('span', {style: 'color: #5861FE; font-weight: bold; margin: 0 4px;'}, `${multipleSelection.value.length}`),
      h('span', '个会话？'),
    ]),
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'info',
    beforeClose: async (action, instance, done) => {
      if (action === 'confirm') {
        instance.confirmButtonLoading = true
        instance.confirmButtonText = '领取中...'
        try {
          const res = await assignSession({
            allocationType: 5,
            fansIds: multipleSelection.value,
            fansOwner: tenantAccountStore.userInfo?.id,
          })
          if (res.status === 0) {
            ElMessage.success(`已成功领取${res.data}个会话`);
            tableRef.value.clearCheckboxRow()
            await getUnAssociatedSessionDataList()
          }
          done()
        } catch (e) {
          done()
          console.log(e)
        }
      } else {
        done()
      }
    }
  }).then(() => {
  }).catch(() => {
    tableRef.value.clearCheckboxRow()
  });
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  pageCurrent.value = val
  getUnAssociatedSessionDataList()
}
// 更新每页条数
const handleUpdatePageSize = (val) => {
  pageSize.value = val
  pageCurrent.value = 1
  getUnAssociatedSessionDataList()
}

defineExpose({
  getUnAssociatedSessionDataList
})

onMounted(() => {
  emitter.on(UPDATE_RECEIVE_SESSION_LIST, getUnAssociatedSessionDataList)

  getTenantData()
  getChannelList()
  getUnAssociatedSessionDataList()
})

onBeforeUnmount(() => {
  emitter.off(UPDATE_RECEIVE_SESSION_LIST)
})
</script>

<template>
  <div>
    <div ref="pageControlsRef">
      <el-form :model="queryForm" inline @keyup.enter="getUnAssociatedSessionDataList">
        <el-form-item label="客户昵称：">
          <el-input
              v-model="queryForm.nickName"
              placeholder="请输入"
              style="width: 150px;"
              clearable
              @clear="getUnAssociatedSessionDataList"
          />
        </el-form-item>
        <el-form-item label="会话来源：">
          <el-select
              v-model="queryForm.source"
              placeholder="请选择"
              style="width: 150px;"
              clearable
              @change="getUnAssociatedSessionDataList"
              @clear="getUnAssociatedSessionDataList"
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
              @clear="getUnAssociatedSessionDataList"
              disabled
          >
            <el-option label="无效" :value="0"/>
            <el-option label="有效" :value="1"/>
          </el-select>
        </el-form-item>
        <el-form-item label="社媒帐号：">
          <el-select
              v-model="queryForm.channelType"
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
              @change="getUnAssociatedSessionDataList"
              @clear="getUnAssociatedSessionDataList"
          >
            <el-option
                v-for="item in channelList"
                :key="item.channelId"
                :label="item.channelName"
                :value="item.channelId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="创建时间：">
          <el-date-picker
              v-model="dateCreateTimeRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              placeholder="请选择"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              @change="handleCreateTimeDateChange"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="getUnAssociatedSessionDataList">查询</el-button>
          <el-button type="primary" @click="handleAssignSession">批量领取会话</el-button>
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
          :row-config="{isHover: true}"
          :column-config="{resizable: true}"
          :virtual-y-config="{enabled: true, gt: 50}"
          :tooltip-config="tooltipConfig"
          @checkbox-change="handleSelectionChange"
          @checkbox-all="handleSelectionAllChange"
          style="width: 100%"
      >
        <vxe-column type="checkbox" width="55" fixed="left"/>
        <vxe-column title="序号" type="seq" width="80" fixed="left"/>
        <vxe-column field="nickName" title="客户昵称" width="240">
          <template #default="{row}">
            <el-text truncated>{{ row.nickName }}</el-text>
          </template>
        </vxe-column>
        <vxe-column title="会话来源" width="140">
          <template #default="{row}">
            <el-text v-if="row.source === 1">同步联系人</el-text>
            <el-text v-else-if="row.source === 2">新粉丝</el-text>
          </template>
        </vxe-column>
        <vxe-column title="社媒帐号">
          <template #default="{row}">
            <div class="flex items-center">
              <span class="text-left truncate flex-1">{{ row.channelName }}</span>
              <el-tag type="info" v-if="row.oauthStatus === 0">无效</el-tag>
              <el-tag type="success" v-else>有效</el-tag>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="createTime" title="创建时间" width="180"/>
        <vxe-column title="社媒渠道" width="180">
          <template #default="{row}">
            <div v-if="row.channelType === 'instagram'" class="flex items-center justify-center">
              <img class="w-4 h-4" src="@/assets/images/instagram2.png" alt=""/>
            </div>
            <div v-else-if="row.channelType === 'messenger'" class="flex items-center justify-center">
              <img class="w-4 h-4" src="@/assets/images/messenger2.png" alt=""/>
            </div>
          </template>
        </vxe-column>
        <vxe-column title="操作" width="120" fixed="right">
          <template #default="{row}">
            <span class="text-primary cursor-pointer" @click="handleClaimConversation(row)">领取会话</span>
          </template>
        </vxe-column>
      </vxe-table>
    </div>

    <div ref="tableFooterRef">
      <pagination
          class="fle justify-end mt-1.5"
          :total="total"
          :current-page="pageCurrent"
          :page-size="pageSize"
          layout="total, prev, pager, next, sizes, jumper"
          @update:currentPage="handleUpdateCurrentPage"
          @update:pageSize="handleUpdatePageSize"
      />
    </div>

    <ConversationRecord
        :drawer="showConversationRecordDrawer"
        @update:drawer="showConversationRecordDrawer = $event"
    />
  </div>
</template>