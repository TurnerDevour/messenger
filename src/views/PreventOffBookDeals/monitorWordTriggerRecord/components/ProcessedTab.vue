<script setup>
import dayjs from "dayjs";
import {batchUpdateTriggeredWords, getSensitiveTriggersPage} from "@/api/monitorWord.js";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {getChannelPage} from "@/api/tenantInfo.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import ChatRecordDrawer from "@/views/PreventOffBookDeals/monitorWordTriggerRecord/drawer/ChatRecordDrawer.vue";
import {ElMessage, ElMessageBox} from "element-plus";
import {useMonitorWordStore} from "@/store/modules/useMonitorWordStore.js";
import MessageTextRenderer from "@/views/home/components/ChatComponents/MessageTextRenderer.vue";

const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 220,
})

const monitorWordStore = useMonitorWordStore()

const tableRef = ref()
const dataList = ref([])
const total = ref(0)
const loading = ref(false)
const queryForm = ref({
  creator: null, // 客服昵称
  channelId: null, // 社媒账号
  nickName: null, // 客户信息
  keyTxt: null, // 敏感词
  sendRule: null, // 发送规则 1-原词发送 2-脱敏处理 3-不发送
  createTimeStart: null, // 触发时间开始
  createTimeEnd: null, // 触发时间结束
  handleTimeStart: null, // 处理时间开始
  handleTimeEnd: null, // 处理时间结束
  statusList: [1, 2], // 状态 0-未处理 1-已处理 2-自动通过
  size: 20,
  current: 1
})
// 获取待处理列表
const getProcessedList = async () => {
  loading.value = true
  try {
    const res = await getSensitiveTriggersPage(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
      monitorWordStore.processedTotal = total.value
    }
  } catch (error) {
    console.error(error)
  } finally {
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
const channelType = ref('messenger')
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

// 触发时间变化
const dateCreateTimeRange = ref(null)
const handleCreateTimeDateChange = (val) => {
  if (val) {
    queryForm.value.createTimeStart = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.createTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getProcessedList()
  } else {
    queryForm.value.createTimeStart = null
    queryForm.value.createTimeEnd = null
    getProcessedList()
  }
}

// 处理时间变化
const dateHandleTimeRange = ref(null)
const handleHandleTimeDateChange = (val) => {
  if (val) {
    queryForm.value.handleTimeStart = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.handleTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getProcessedList()
  } else {
    queryForm.value.handleTimeStart = null
    queryForm.value.handleTimeEnd = null
    getProcessedList()
  }
}

// 自定义tooltip内容
const withVNode = (data) => {
  const nodes = buildTriggeredWordNodes(data.cellValue, data.row?.triggeredWords)

  return h(
      'div',
      {
        style: {color: '#FFFFFF', width: '300px', textAlign: 'justify', whiteSpace: 'pre-wrap', wordBreak: 'break-all'}
      },
      nodes.map((node, index) => h(
          'span',
          {
            key: index,
            style: node.highlighted ? {color: '#F56C6C'} : null,
          },
          node.text
      ))
  )
}

// 批量处理
const handleBatch = () => {
  if (multipleSelection.value.length <= 0) {
    ElMessage.warning('请先选择要处理的记录')
    return
  }

  const ids = multipleSelection.value.map(item => item.id)

  ElMessageBox.confirm(`对选中的 ${multipleSelection.value.length} 条数据改为“未处理”？`, '批量改未处理', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await batchUpdateTriggeredWords({ids: ids, status: 0})
      if (res.status === 0) {
        ElMessage.success('敏感词触发记录批量处理成功');
        await getProcessedList();

        monitorWordStore.pendingTotal += ids.length
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
    tableRef.value?.clearSelection();
  });
}

// 查看对话
const conversationDrawer = ref(false)
const conversationData = ref(null)
const handleConversation = (row) => {
  conversationData.value = row
  conversationDrawer.value = true
}

// 多选框选中数据
const multipleSelection = ref([])
const handleMulSelectionChange = (val) => {
  multipleSelection.value = val
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getProcessedList()
}

const escapeRegExp = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const buildTriggeredWordNodes = (content = '', triggeredWords = []) => {
  const text = String(content || '')
  const words = (triggeredWords || [])
      .map(item => String(item?.word || '').trim())
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)

  if (!text) return []
  if (!words.length) return [{type: 'text', text, highlighted: false}]

  const regex = new RegExp(words.map(word => escapeRegExp(word)).join('|'), 'gi')
  const nodes = []
  let lastIndex = 0

  for (const match of text.matchAll(regex)) {
    const index = match.index ?? 0

    if (index > lastIndex) {
      nodes.push({type: 'text', text: text.slice(lastIndex, index), highlighted: false})
    }

    nodes.push({type: 'text', text: match[0], highlighted: true})
    lastIndex = index + match[0].length
  }

  if (lastIndex < text.length) {
    nodes.push({type: 'text', text: text.slice(lastIndex), highlighted: false})
  }

  return nodes
}


onMounted(() => {
  getChannelList()
  getSubAccountList()
  getProcessedList()
})

defineExpose({
  getProcessedList,
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div>
      <div ref="pageControlsRef">
        <el-form :model="queryForm" inline @keyup.enter="getProcessedList">
          <el-form-item label="客服名称：">
            <el-select
                v-model="queryForm.creator"
                placeholder="请选择"
                clearable
                style="width: 150px;"
                @change="getProcessedList"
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
                style="width: 200px;"
                clearable
                @change="getProcessedList"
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
          <el-form-item label="客户信息：">
            <el-input
                v-model="queryForm.nickName"
                placeholder="请输入客户信息"
                style="width: 120px;"
                clearable
                @change="getProcessedList"
            />
          </el-form-item>
          <el-form-item label="敏感词：">
            <el-input
                v-model="queryForm.keyTxt"
                placeholder="请输入敏感词"
                style="width: 120px;"
                clearable
                @change="getProcessedList"
            />
          </el-form-item>
          <el-form-item label="发送规则：">
            <el-select
                v-model="queryForm.sendRule"
                placeholder="请选择"
                clearable
                style="width: 100px;"
                @change="getProcessedList"
            >
              <el-option label="原词发送" :value="1"/>
              <el-option label="不发送" :value="2"/>
              <el-option label="脱敏处理" :value="3"/>
            </el-select>
          </el-form-item>
          <el-form-item label="触发时间：">
            <el-date-picker
                v-model="dateCreateTimeRange"
                type="daterange"
                value-format="YYYY-MM-DD"
                placeholder="请选择"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                @change="handleCreateTimeDateChange"
                style="width: 260px;"
            />
          </el-form-item>
          <el-form-item label="处理时间：">
            <el-date-picker
                v-model="dateHandleTimeRange"
                type="daterange"
                value-format="YYYY-MM-DD"
                placeholder="请选择"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                @change="handleHandleTimeDateChange"
                style="width: 260px;"
            />
          </el-form-item>
          <el-form-item>
            <el-button color="#5861FE" @click="getProcessedList">查询</el-button>
            <el-button color="#5861FE" @click="handleBatch">批量改未处理</el-button>
          </el-form-item>
        </el-form>
      </div>

      <div ref="tableWrapperRef">
        <el-table
            ref="tableRef"
            :data="dataList"
            v-loading="loading"
            :height="tableViewHeight"
            border
            style="width: 100%;"
            show-overflow-tooltip
            @selection-change="handleMulSelectionChange"
        >
          <el-table-column align="center" type="selection" width="55"/>
          <el-table-column fixed align="center" type="index" label="序号" width="55"/>
          <el-table-column align="center" label="敏感词" prop="triggeredWords" width="180" show-overflow-tooltip>
            <template #default="{row}">
              <div class="space-x-2">
                <el-tag
                    v-for="tag in row.triggeredWords.slice(0, 3)"
                    :key="tag.triggerId"
                    size="small"
                    style="color: #5861FE;border: none;"
                >
                  {{ tag.word }}
                </el-tag>
                <span v-if="row.triggeredWords.length > 3" class="text-xs text-[#424242] ml-1">
                等{{ row.triggeredWords.length - 3 }}个标签
              </span>
              </div>
            </template>
          </el-table-column>
          <el-table-column align="center" label="触发内容" prop="content" width="300" show-overflow-tooltip :tooltip-formatter="withVNode">
            <template #default="{row}">
              <div class="flex w-full min-w-0 items-center overflow-hidden">
                <MessageTextRenderer
                    class="w-full min-w-0 flex-1 text-sm"
                    :nodes="buildTriggeredWordNodes(row.content, row.triggeredWords)"
                    :single-line="true"
                />
              </div>
            </template>
          </el-table-column>
          <el-table-column align="center" label="客服名称" prop="employeeName" width="150" show-overflow-tooltip/>
          <el-table-column align="center" label="社媒帐号" prop="channelName" width="150" show-overflow-tooltip/>
          <el-table-column align="center" label="社媒渠道" prop="channelType" width="150" show-overflow-tooltip>
            <template #default="{row}">
              <span v-if="row.channelType === 'messenger'">Facebook</span>
              <span v-else-if="row.channelType === 'instagram'">Instagram</span>
            </template>
          </el-table-column>
          <el-table-column align="center" label="客户信息" prop="cusNickName" width="150" show-overflow-tooltip>
            <template #default="{row}">
              <span>{{ row.cusRemarkName || row.cusNickName }}</span>
            </template>
          </el-table-column>
          <el-table-column align="center" label="发送规则" prop="sendRule" width="180" show-overflow-tooltip>
            <template #default="{row}">
              <span v-if="row.sendRule === 1">原词发送(不提示发送人)</span>
              <span v-else-if="row.sendRule === 2">脱敏处理(替换成**) </span>
              <span v-else-if="row.sendRule === 3">不发送(并提示发送人)</span>
            </template>
          </el-table-column>
          <el-table-column fixed="right" align="center" label="触发时间" width="200" prop="createTime" show-overflow-tooltip/>
          <el-table-column fixed="right" align="center" label="处理时间" width="200" prop="handleTime" show-overflow-tooltip/>
          <el-table-column fixed="right" align="center" label="状态" prop="status" width="100" show-overflow-tooltip>
            <template #default="{row}">
              <el-tag type="danger" v-if="row.status === 0">未处理</el-tag>
              <el-tag type="success" v-if="row.status === 1 || row.status === 2">已处理</el-tag>
            </template>
          </el-table-column>
          <el-table-column fixed="right" align="center" label="操作" width="100">
            <template #default="{row}">
              <el-link type="primary" underline="never" @click="handleConversation(row)">查看对话</el-link>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div ref="tableFooterRef">
        <pagination
            class="fle justify-end mt-1.5"
            :total="total"
            :current-page="queryForm.current"
            :page-size="queryForm.size"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>
    </div>

    <ChatRecordDrawer
        :drawer="conversationDrawer"
        :row-data="conversationData"
        @update:drawer="conversationDrawer=$event"
    />
  </div>
</template>