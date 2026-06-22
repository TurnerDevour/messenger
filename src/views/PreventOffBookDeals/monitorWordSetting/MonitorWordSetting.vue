<script setup>
import dayjs from "dayjs";
import {deleteSensitiveWords, getSensitiveWordsPage} from "@/api/monitorWord.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import AddMonitorWordDialog from "@/views/PreventOffBookDeals/monitorWordSetting/dialog/AddMonitorWordDialog.vue";
import EditMonitorWordDialog from "@/views/PreventOffBookDeals/monitorWordSetting/dialog/EditMonitorWordDialog.vue";
import {ElMessage, ElMessageBox} from "element-plus";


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

const tableRef = ref()
const total = ref(0)
const loading = ref(false)
const dataList = ref([])
const queryForm = ref({
  word: null, // 敏感词
  matchType: null, // 匹配类型
  createTimeStart: null, // 创建时间开始
  createTimeEnd: null, // 创建时间结束
  sendRule: null, // 发送规则 1-原词发送 2-脱敏处理 3-不发送
  needManualProcessing: null, // 是否需人工处理 0-否 1-是
  current: 1,
  size: 20
})
// 获取列表数据
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getSensitiveWordsPage(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  }finally {
    loading.value = false
  }
}

// 创建时间变化
const dateCreateTimeRange = ref(null)
const handleCreateTimeDateChange = (val) => {
  if (val) {
    queryForm.value.createTimeStart = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.createTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getDataList()
  } else {
    queryForm.value.createTimeStart = null
    queryForm.value.createTimeEnd = null
    getDataList()
  }
}

// 新增敏感词
const rowData = ref(null)
const addMonitorWordVisible = ref(false)
const handleAdd = () => {
  rowData.value = null
  addMonitorWordVisible.value = true
}

// 编辑敏感词
const editMonitorWordVisible = ref(false)
const handleEdit = (row) => {
  rowData.value = row
  editMonitorWordVisible.value = true
}

// 批量删除
const handleBatchDel = () => {
  if (selectedRows.value.length <= 0) {
    ElMessage.warning('请先选择要删除的敏感词')
    return
  }

  const ids = selectedRows.value.map(item => item.id)

  ElMessageBox.confirm('是否确认删除选中数据？', '温馨提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await deleteSensitiveWords({ids: ids})
      if (res.status === 0) {
        ElMessage.success('敏感词已删除');
        await getDataList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
    tableRef.value?.clearSelection();
  });
}

// 删除敏感词
const handleDel = (row) => {
  ElMessageBox.confirm('是否确认删除选中数据？', '温馨提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await deleteSensitiveWords({ids: row.id})
      if (res.status === 0) {
        ElMessage.success('敏感词已删除');
        await getDataList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

// 多选框选中项变化
const selectedRows = ref([])
const handleSelectionChange = (val) => {
  selectedRows.value = val
}

// 分页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getDataList()
}

onMounted(() => {
  getDataList()
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div class="p-4">
      <div ref="pageControlsRef">
        <el-form :model="queryForm" inline @keyup.enter="getDataList">
        <el-form-item label="敏感词：">
          <el-input style="width: 120px;" v-model="queryForm.word" placeholder="请输入" clearable @clear="getDataList"/>
        </el-form-item>
        <el-form-item label="匹配方式：">
          <el-select v-model="queryForm.matchType" placeholder="请选择" clearable @change="getDataList" style="width: 120px;">
            <el-option label="精准匹配" :value="1"/>
            <el-option label="模糊匹配" :value="2"/>
          </el-select>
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
              style="width: 300px"
          />
        </el-form-item>
        <el-form-item label="发送规则：">
          <el-select v-model="queryForm.sendRule" placeholder="请选择" clearable @change="getDataList" style="width: 120px;">
            <el-option label="原词发送" :value="1"/>
            <el-option label="脱敏处理" :value="2"/>
            <el-option label="不发送" :value="3"/>
          </el-select>
        </el-form-item>
        <el-form-item label="是否需人工处理：">
          <el-select v-model="queryForm.needManualProcessing" placeholder="请选择" clearable @change="getDataList" style="width: 100px;">
            <el-option label="是" :value="1"/>
            <el-option label="否" :value="0"/>
          </el-select>
        </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="getDataList">查询</el-button>
            <el-button type="primary" @click="handleAdd">新增敏感词</el-button>
            <el-button plain @click="handleBatchDel">批量删除</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div ref="tableWrapperRef">
        <el-table
            ref="tableRef"
            :data="dataList"
            :height="tableViewHeight"
            v-loading="loading"
            border
            stripe
            style="width: 100%;"
            @selection-change="handleSelectionChange"
        >
        <el-table-column type="selection" align="center" width="55"/>
        <el-table-column type="index" label="序号" align="center" width="55"/>
        <el-table-column prop="word" label="敏感词" align="center" show-overflow-tooltip/>
        <el-table-column prop="matchType" label="匹配方式" align="center" width="100">
          <template #default="{row}">
            <span v-if="row.matchType === 1">精准匹配</span>
            <span v-else-if="row.matchType === 2">模糊匹配</span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" align="center" show-overflow-tooltip/>
        <el-table-column prop="sendRule" label="发送规则" align="center" width="120">
          <template #default="{row}">
            <span v-if="row.sendRule === 1">原词发送</span>
            <span v-else-if="row.sendRule === 2">脱敏处理</span>
            <span v-else-if="row.sendRule === 3">不发送</span>
          </template>
        </el-table-column>
        <el-table-column prop="needManualProcessing" label="是否需人工处理" align="center" width="140">
          <template #default="{row}">
            <span v-if="row.needManualProcessing === 1">是</span>
            <span v-else-if="row.needManualProcessing === 0">否</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="120">
          <template #default="{row}">
            <div class="grid grid-cols-2 gap-2">
              <el-link type="primary" underline="never" @click="handleEdit(row)">编辑</el-link>
              <el-link type="primary" underline="never" @click="handleDel(row)">删除</el-link>
            </div>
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

    <AddMonitorWordDialog
        :add-monitor-word-visible="addMonitorWordVisible"
        :row-data="rowData"
        @update:add-monitor-word-visible="addMonitorWordVisible = $event"
        @refresh="getDataList"
    />

    <EditMonitorWordDialog
        :edit-monitor-word-visible="editMonitorWordVisible"
        :row-data="rowData"
        @update:edit-monitor-word-visible="editMonitorWordVisible = $event"
        @refresh="getDataList"
    />
  </div>
</template>