<script setup>
import {deletePaymentWhiteList, getPaymentWhiteListPage} from "@/api/violation.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {staticFileUrl} from "@/utils/config.js";
import AddOrEditWhiteListDialog from "@/views/PreventOffBookDeals/paymentWhitelist/dialog/AddOrEditWhiteListDialog.vue";
import {ElMessage, ElMessageBox} from "element-plus";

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

const loading = ref(false)
const pageNum = ref(1)
const pageSize = ref(20)
const total = ref(0)
const dataList = ref([])
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getPaymentWhiteListPage({
      current: pageNum.value,
      size: pageSize.value,
    })
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

// 新增收款白名单
const rowData = ref(null)
const addOrEditWhiteListVisible = ref(false)
const handleAdd = () => {
  rowData.value = null
  addOrEditWhiteListVisible.value = true
}

// 编辑收款白名单
const handleEdit = (row) => {
  rowData.value = row
  addOrEditWhiteListVisible.value = true
}

// 删除收款白名单
const handleDelete = (row) => {
  ElMessageBox.confirm('是否确认删除此项数据？', '温馨提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await deletePaymentWhiteList({id: row.id})
      if (res.status === 0) {
        ElMessage.success('此条白名单已删除');
        await getDataList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  pageNum.value = val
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
        <div class="flex flex-col pb-4 border-b border-gray-200">
          <div class="text-lg mb-2">收款白名单</div>
          <div class="text-xs text-gray-400">指公司内部的统一收款渠道（微信、支付宝、加密钱包等），当设置收款白名单后，发出该收款码/地址时将不会触发违规收款记录。</div>
        </div>

        <div class="my-3">
          <el-button type="primary" @click="handleAdd">新增</el-button>
        </div>
      </div>

      <div ref="tableWrapperRef">
        <el-table
            v-loading="loading"
            :data="dataList"
            :height="tableViewHeight"
            border
            show-overflow-tooltip
            style="width: 100%;"
        >
          <el-table-column fixed align="center" type="index" label="序号" width="55"/>
          <el-table-column align="center" prop="imageUrl" label="图片" width="200">
            <template #default="{row}">
              <el-image
                  v-if="row.imageUrl"
                  :src="staticFileUrl+row.imageUrl"
                  :preview-src-list="[staticFileUrl+row.imageUrl]"
                  :zoom-rate="1.2"
                  :max-scale="7"
                  :min-scale="0.2"
                  show-progress
                  style="width: 80px; "
                  preview-teleported
                  hide-on-click-modal
                  fit="cover"
              />
              <span v-else>暂无</span>
            </template>
          </el-table-column>
          <el-table-column align="center" prop="paymentLink" label="支付链接地址"/>
          <el-table-column align="center" prop="createdTime" label="创建时间" width="200"/>
          <el-table-column fixed="right" align="center" label="操作" width="130">
            <template #default="{row}">
              <div class="grid grid-cols-2 gap-1">
                <el-link type="primary" underline="never" @click="handleEdit(row)">编辑</el-link>
                <el-link type="primary" underline="never" @click="handleDelete(row)">删除</el-link>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div ref="tableFooterRef">
        <pagination
            class="fle justify-end mt-1.5"
            :total="total"
            :current-page="pageNum"
            :page-size="pageSize"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>
    </div>

    <AddOrEditWhiteListDialog
        :row-data="rowData"
        :add-or-edit-white-list-visible="addOrEditWhiteListVisible"
        @update:addOrEditWhiteListVisible="addOrEditWhiteListVisible = $event"
        @refresh="getDataList"
    />
  </div>
</template>

<style scoped lang="scss">
</style>