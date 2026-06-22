<script setup lang="js">
import {VxeColumn, VxeTable} from "vxe-table";
import {ElMessage, ElMessageBox} from "element-plus";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {batchDeleteFacebookUser, getFacebookUserPage, syncFacebookUserPageList} from "@/api/facebookUser.js";

const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 240,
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
const total = ref(0)
const queryForm = ref({
  name: null,
  oauthStatus: null,
  current: 1,
  pageSize: 100,
})
const getUserDataList = async () => {
  try {
    loading.value = true
    const res = await getFacebookUserPage(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
      loading.value = false
    }
  } catch (e) {
    loading.value = false
    console.log(e)
  }
}

// 删除FB账号
const handleDeleteFBAccount = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error('请至少选择一条数据')
    return
  }

  const ids = multipleSelectionList.value.map(item => item.id)

  ElMessageBox.confirm('删除后客服人员将无法继续接收和回复消息，是否继续？', {
    title: '温馨提示',
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  }).then(async () => {
    const res = await batchDeleteFacebookUser({
      ids: ids
    })
    if (res.status === 0) {
      ElMessage.success('删除成功')
      tableRef.value.clearCheckboxRow()
      await getUserDataList()
    }

    scrollToTop.value = false
  }).catch(() => {
    tableRef.value.clearCheckboxRow()
  })
}

// 同步FB账号
const asyncIds = ref([])
const handleSyncFbAccount = async (row) => {
  ElMessageBox.confirm(`是否同步【${row.name}】账号？`, {
    title: '温馨提示',
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  }).then(async () => {
    if (asyncIds.value.includes(row.id)) return
    asyncIds.value.push(row.id)
    try {
      const res = await syncFacebookUserPageList({
        fbUserId: row.fbUserId
      })

      if (res.status === 0) {
        ElMessage.success('同步成功')
        await getUserDataList()
      }
      scrollToTop.value = false
    } catch (e) {
      console.log(e)
    } finally {
      const idx = asyncIds.value.indexOf(row.id)
      if (idx > -1) asyncIds.value.splice(idx, 1)
    }
  }).catch(() => {

  })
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

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getUserDataList()
  scrollToTop.value = true
}

// 更新每页条数
const handleUpdateCurrentSize = (val) => {
  queryForm.value.pageSize = val
  getUserDataList()
  scrollToTop.value = true
}

onMounted(() => {
  getUserDataList()
})
</script>

<template>
  <div class="">
    <div ref="pageControlsRef">
      <el-form :model="queryForm" inline @keyup.enter="getUserDataList">
        <el-form-item label="FB账号：">
          <el-input
              v-model="queryForm.name"
              placeholder="请输入昵称或FBID"
              clearable
              style="width: 150px;"
              @clear="getUserDataList"
          />
        </el-form-item>
        <el-form-item label="FB授权状态：">
          <el-select
              v-model="queryForm.oauthStatus"
              placeholder="请选择"
              clearable
              style="width: 120px;"
              @clear="getUserDataList"
              @change="getUserDataList"
          >
            <el-option label="授权有效" :value="1"/>
            <el-option label="授权失效" :value="0"/>
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="getUserDataList">查询</el-button>
          <el-button :type="multipleSelectionList.length > 0 ? 'danger': 'info'" @click="handleDeleteFBAccount">删除</el-button>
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
          :virtual-y-config="{enabled: true, gt: 50, scrollToTopOnChange: scrollToTop}"
          :tooltip-config="tooltipConfig"
          @checkbox-change="handleSelectionChange"
          @checkbox-all="handleSelectionAllChange"
          style="width: 100%"
      >
      <vxe-column type="checkbox" width="55" fixed="left"/>
      <vxe-column title="序号" type="seq" width="50" fixed="left"/>
      <vxe-column align="center" title="FB用户账号">
        <template #default="{row}">
          <div class="flex flex-col items-center">
            <OverflowTooltip :text="row.name"/>
            <span class="text-[#999] text-xs ellipsis">{{ row.fbUserId }}</span>
          </div>
        </template>
      </vxe-column>
      <vxe-column field="pageCount" align="center" title="主页数量" show-overflow-tooltip/>
      <vxe-column field="authorizationTime" align="center" title="授权时间" show-overflow-tooltip/>
      <vxe-column fixed="right" align="center" title="FB授权状态" width="110" show-overflow-tooltip>
        <template #default="{row}">
          <el-tag effect="dark" type="success" v-if="row.oauthStatus === 1">授权有效</el-tag>
          <el-tag effect="dark" type="info" v-else>授权失效</el-tag>
        </template>
      </vxe-column>
      <vxe-column fixed="right" align="center" title="操作" width="100">
        <template #default="{row}">
          <el-link
              type="primary"
              underline="never"
              :disabled="asyncIds.includes(row.id)"
              @click="handleSyncFbAccount(row)"
          >
            <el-icon v-if="asyncIds.includes(row.id)" class="is-loading">
              <Loading/>
            </el-icon>
            同步账号
          </el-link>
        </template>
      </vxe-column>
      </vxe-table>
    </div>

    <div ref="tableFooterRef">
      <pagination
          class="flex justify-end mt-1.5"
          :total="total"
          :current-page="queryForm.current"
          :page-size="queryForm.pageSize"
          :page-sizes="[20,50,100,300,500]"
          layout="total, sizes, prev, pager, next, jumper"
          @update:currentPage="handleUpdateCurrentPage"
          @update:pageSize="handleUpdateCurrentSize"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.ellipsis {
  display: inline-block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 200px;
}
</style>