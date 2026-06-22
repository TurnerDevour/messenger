<script setup lang="js">
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {deleteUserTag, pagePublicTags} from "@/api/userTag.js";
import AddOrEditLabelDialog from "@/views/myClient/labelSetting/dialog/AddOrEditLabelDialog.vue";
import {ElMessageBox} from "element-plus";

const {tableHeight} = useTableHeight();
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 240,
})

// 获取公共标签列表
const publicLabelList = ref([])
const total = ref(0)
const loading = ref(false)
const queryForm = ref({
  tagText: null, // 客户昵称
  employeeName: null, // 创建人
  owner: null,
  current: 1,
  size: 20
})
const getPublicLabelList = async () => {
  loading.value = true
  try {
    const res = await pagePublicTags(queryForm.value)
    if (res.status === 0) {
      publicLabelList.value = res.data.records
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

// 添加标签
const rowData = ref(null)
const addOrEditLabelVisible = ref(false)
const addLabel = () => {
  rowData.value = null
  addOrEditLabelVisible.value = true
}

// 编辑标签
const editLabel = (row) => {
  rowData.value = row
  addOrEditLabelVisible.value = true
}

// 删除标签
const deleteLabel = (row) => {
  ElMessageBox.confirm(`是否确认删除【${row.tagText}】标签？`, '提示', {
    title: '温馨提示',
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  }).then(async () => {
    const res = await deleteUserTag({id: row.id})
    if (res.status === 0) {
      await getPublicLabelList()
    }
  }).catch(() => {
    // 用户取消操作
  })
}

const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getPublicLabelList()
}

onMounted(() => {
  getPublicLabelList()
})

defineExpose({
  getPublicLabelList
})
</script>

<template>
  <div class="">
    <div ref="pageControlsRef">
      <el-form :model="queryForm" inline @keyup.enter="getPublicLabelList">
        <el-form-item label="标签名称：">
          <el-input
              v-model="queryForm.tagText"
              placeholder="请输入"
              clearable
              style="width: 150px;"
              @clear="getPublicLabelList"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="getPublicLabelList">搜索</el-button>
          <el-button type="primary" @click="addLabel">添加标签</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div ref="tableWrapperRef">
      <el-table
          v-loading="loading"
          :data="publicLabelList"
          :height="tableViewHeight"
          border
          style="width: 100%;"
      >
        <el-table-column align="center" label="序号" type="index" width="55"/>
        <el-table-column align="center" label="标签名称" prop="tagText" show-overflow-tooltip/>
        <el-table-column align="center" label="标记客户数" show-overflow-tooltip>
          <template #default="{row}">
            <span>{{ row.userCount }}人</span>
          </template>
        </el-table-column>
        <el-table-column align="center" label="创建人" prop="employeeName" show-overflow-tooltip/>
        <el-table-column align="center" label="创建时间" prop="createTime" show-overflow-tooltip/>
        <el-table-column align="center" label="操作" width="150">
          <template #default="{row}">
            <el-link underline="never" type="primary" @click="editLabel(row)">编辑</el-link>
            <el-link underline="never" type="primary" style="margin-left: 10px;" @click="deleteLabel(row)">删除</el-link>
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

    <AddOrEditLabelDialog
        :add-or-edit-label-visible="addOrEditLabelVisible"
        :row-data="rowData"
        @update:addOrEditLabelVisible="addOrEditLabelVisible = $event"
        @refreshData="getPublicLabelList"
    />
  </div>
</template>