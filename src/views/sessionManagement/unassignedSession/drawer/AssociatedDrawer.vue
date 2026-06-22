<script setup>
import {getAssociatedAccountPage} from "@/api/associatedAccount.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import EditAssociatedDialog from "@/views/sessionManagement/unassignedSession/dialog/EditAssociatedDialog.vue";
import {updateTenantInfo} from "@/api/tenantInfo.js";
import {ElMessage} from "element-plus";

const {tableHeight} = useTableHeight();
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 180,
})
let drawerHeightRefreshTimer = null

const refreshDrawerTableHeight = async () => {
  await nextTick()
  await refreshAvailableHeight()

  clearTimeout(drawerHeightRefreshTimer)
  drawerHeightRefreshTimer = setTimeout(() => {
    refreshAvailableHeight()
  }, 320)
}

const props = defineProps({
  fansType: Number,
  drawer: Boolean,
  tenantData: Object,
})
const emit = defineEmits(['update:drawer', 'refreshData'])

watch(() => props.drawer, async (val) => {
  if (val) {
    await refreshDrawerTableHeight()
    form.value.associatedEnable = props.tenantData.associatedEnable

    // 获取所有设置了关联客服的账号
    await getAssociatedAccount()
  } else {
    clearTimeout(drawerHeightRefreshTimer)
  }
})

const formRef = ref()
const form = ref({
  associatedEnable: false
})

// 获取所有设置了关联客服的Line账号
const dataList = ref([])
const pageCurrent = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)
const getAssociatedAccount = async () => {
  loading.value = true
  const res = await getAssociatedAccountPage({
    current: pageCurrent.value,
    size: pageSize.value
  })
  if (res.status === 0) {
    loading.value = false
    dataList.value = res.data.records
    total.value = res.data.total
    await refreshDrawerTableHeight()
  }
}

// 设置关联账号
const setAssociatedVisible = ref(false)
const setInfo = ref(null)
const handleSettingAssociated = (row) => {
  setAssociatedVisible.value = true
  setInfo.value = row
}

// 展平数据
const flatData = computed(() => dataList.value.flatMap(item => {
  const arr = item.setting.associatedAccounts || []
  if (!arr.length) {
    return [{
      ...item,
      employeeName: '',
      accountName: '',
      _rowSpan: 1,
      _isFirst: true
    }]
  }
  return arr.map((acct, idx) => ({
    ...item,
    ...acct,
    _rowSpan: arr.length,
    _isFirst: idx === 0
  }))
}))

// 合并行
const objectSpanMethod = ({row, column}) => {
  if (column.property === 'channelName') {
    return row._isFirst
        ? {rowspan: row._rowSpan, colspan: 1}
        : {rowspan: 0, colspan: 0}
  }
}

const handleUpdateCurrentPage = (val) => {
  pageCurrent.value = val
  getAssociatedAccount()
}

const handleClose = () => {
  emit('update:drawer', false)
}

const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      const res = await updateTenantInfo({
        associatedEnable: form.value.associatedEnable
      })

      if (res.status === 0) {
        ElMessage.success('设置成功')
        handleClose()
        emit('refreshData')
      }
    }
  })
}

onBeforeUnmount(() => {
  clearTimeout(drawerHeightRefreshTimer)
})
</script>

<template>
  <CustomDrawer
      :model-value="drawer"
      :with-header="true"
      :show-footer="true"
      :destroy-on-close="true"
      title="设置"
      size="50%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <div class="">
      <el-form class="px-5" :model="form" ref="formRef">
        <div ref="pageControlsRef">
          <el-form-item label="关联账号：" prop="associatedEnable">
            <el-switch
                v-model="form.associatedEnable"
                active-text="开启"
                inactive-text="关闭"
                inline-prompt
                style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
            />
          </el-form-item>
        </div>

        <el-form-item>
          <div ref="tableWrapperRef" class="w-full">
            <el-table
                v-loading="loading"
                :data="flatData"
                :span-method="objectSpanMethod"
                :height="tableViewHeight"
                border
                style="width: 100%"
            >
            <el-table-column align="center" prop="channelName" label="主页名称">
              <template #default="{row}">
                <div class="flex items-center flex-col px-2">
                  <div class="flex justify-center items-center gap-2">
                    <el-text truncated>{{ row.channelName }}</el-text>
                    <el-tag type="info" v-if="row.oauthStatus === 0">无效</el-tag>
                    <el-tag type="success" v-else>有效</el-tag>
                  </div>
                  <div class="flex text-xs text-[#999] mt-2">
                    {{ row.channelId }}
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column align="center" label="客服名称" show-overflow-tooltip>
              <template #default="{row}">
                <el-text truncated v-if="row.accountName && row.employeeName">{{ row.employeeName }}（{{ row.accountName }}）</el-text>
                <el-text v-else>暂无</el-text>
              </template>
            </el-table-column>
            <el-table-column align="center" label="操作" width="100">
              <template #default="{row}">
                <el-text style="color:#5861FE;" class="cursor-pointer" @click="handleSettingAssociated(row)">设置</el-text>
              </template>
            </el-table-column>
            </el-table>
          </div>
        </el-form-item>

        <div ref="tableFooterRef">
          <pagination
              class="flex justify-end mt-1.5"
              :total="total"
              :current-page="pageCurrent"
              :page-size="pageSize"
              layout="total, prev, pager, next, jumper"
              @update:currentPage="handleUpdateCurrentPage"
          />
        </div>
      </el-form>
    </div>
  </CustomDrawer>

  <EditAssociatedDialog
      :fans-type="props.fansType"
      :edit-associated-visible="setAssociatedVisible"
      :associated-data="setInfo"
      @update:editAssociatedVisible="setAssociatedVisible=$event"
      @refreshData="getAssociatedAccount"
  />
</template>

<style scoped lang="scss">

</style>
