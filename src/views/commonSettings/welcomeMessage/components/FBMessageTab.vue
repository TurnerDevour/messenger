<script setup>
import {useRouter} from 'vue-router'
import {deleteWelcomeRule, getWelcomeRulePage, updateStatus} from "@/api/welcomeRule.js";
import {VxeColumn, VxeTable} from "vxe-table";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {ElMessage, ElMessageBox} from "element-plus";
import AddOrUpdateRuleDialog from "@/views/commonSettings/welcomeMessage/dialog/AddOrUpdateRuleDialog.vue";
import ChannelAccountDialog from "@/views/commonSettings/welcomeMessage/dialog/ChannelAccountDialog.vue";
import {Search} from "@element-plus/icons-vue";

const router = useRouter()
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
const tableRef = ref()
const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300
})

const queryForm = ref({
  ruleName: null,
  current: 1,
  size: 100
})

const loading = ref(false)
const welcomeRuleList = ref([])
const total = ref(0)
const getWelcomeRuleList = async () => {
  loading.value = true
  try {
    const res = await getWelcomeRulePage(queryForm.value)
    if (res.status === 0) {
      welcomeRuleList.value = res.data?.records
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

const addOrUpdateRuleVisible = ref(false)
const ruleData = ref(null)
const handleAddWelcome = () => {
  ruleData.value = null
  addOrUpdateRuleVisible.value = true
}

const handleEdit = (row) => {
  ruleData.value = row
  addOrUpdateRuleVisible.value = true
}

const handleDelete = (row) => {
  ElMessageBox.confirm('是否确认删除选中数据？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await deleteWelcomeRule({id: row.id})
      if (res.status === 0) {
        ElMessage.success('删除成功')
        await getWelcomeRuleList()
      }
    } catch (e) {
      console.log(e)
    }
  }).catch(() => {
  })
}

const ruleId = ref(null)
const switchLoading = ref(false)
const handleStatusChange = async (row) => {
  ruleId.value = row.id
  switchLoading.value = true
  try {
    const res = await updateStatus({
      id: row.id,
      status: row.status,
    })

    if (res.status === 0) {
      ElMessage.success('操作成功')
      await getWelcomeRuleList()
    } else {
      row.status = row.status === 1 ? 0 : 1
    }
  } catch (e) {
    console.log(e)
  } finally {
    ruleId.value = null
    switchLoading.value = false
  }
}

const channelDialogVisible = ref(false)
const selectedChannelRow = ref(null)
const handleSelectChannel = (row) => {
  selectedChannelRow.value = row
  channelDialogVisible.value = true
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
const handleUpdateCurrentPage = async (val) => {
  queryForm.value.current = val
  await getWelcomeRuleList()
  scrollToTop.value = true
}

// 更新每页条数
const handleUpdatePageSize = async (val) => {
  queryForm.value.size = val
  queryForm.value.current = 1
  await getWelcomeRuleList()
  scrollToTop.value = true
}

const handleToIntegration = () => {
  router.replace({
    name: 'messengerAccount'
  })
}

onMounted(() => {
  getWelcomeRuleList()
})
</script>

<template>
  <div class="">
    <div ref="pageControlsRef">
      <el-alert title="Info alert" type="info" :closable="false" show-icon>
          <template #title>
            <div class="flex items-center">
              <span>如需设置欢迎语，设置前往</span>
              <span class="text-primary cursor-pointer px-1" @click="handleToIntegration">账号集成/Facebook主页</span>
              <span>菜单，点击批量设置欢迎语。</span>
            </div>
          </template>
        </el-alert>

      <el-form :model="queryForm" inline class="mt-4" @submit.prevent="getWelcomeRuleList">
        <el-form-item label="欢迎语名称">
          <el-input
              v-model="queryForm.ruleName"
              placeholder="请输入欢迎语名称"
              clearable
              @clear="getWelcomeRuleList"
          />
        </el-form-item>
        <el-form-item>
          <el-button dark color="#5861FE" @click="getWelcomeRuleList">查询</el-button>
          <el-button dark color="#5861FE" @click="handleAddWelcome">新增欢迎语</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div ref="tableWrapperRef">
      <vxe-table
          ref="tableRef"
          v-loading="loading"
          border
          align="center"
          show-overflow
          :data="welcomeRuleList"
          :height="tableViewHeight"
          :row-config="{isHover: true}"
          :column-config="{resizable: true}"
          :virtual-y-config="{enabled: true, gt: 50, scrollToTopOnChange: scrollToTop}"
          :tooltip-config="tooltipConfig"
          @checkbox-change="handleSelectionChange"
          @checkbox-all="handleSelectionAllChange"
          style="width: 100%"
      >
      <vxe-column title="序号" type="seq" width="55" fixed="left"/>
      <vxe-column field="ruleName" title="欢迎语名称"/>
      <vxe-column field="replyFansCount" title="回复粉丝数"/>
      <vxe-column title="应用社媒账号">
        <template #default="{row}">
          <div class="flex justify-center items-center gap-1 cursor-pointer" @click="handleSelectChannel(row)">
            <span>{{ row.channelCount }}</span>
            <el-icon class="text-[#5861FE]">
              <Search/>
            </el-icon>
          </div>
        </template>
      </vxe-column>
      <vxe-column field="createTime" title="创建时间"/>
      <vxe-column title="状态">
        <template #default="{row}">
          <el-switch
              v-model="row.status"
              :active-value="1"
              :inactive-value="0"
              :loading="row.id === ruleId ? switchLoading : false"
              inline-prompt
              active-text="启用"
              inactive-text="禁用"
              style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
              @change="handleStatusChange(row)"
          />
        </template>
      </vxe-column>
      <vxe-column title="操作" width="100">
        <template #default="{row}">
          <el-button color="#5861FE" link @click="handleEdit(row)">编辑</el-button>
          <el-button color="#5861FE" link @click="handleDelete(row)">删除</el-button>
        </template>
      </vxe-column>
      </vxe-table>
    </div>

    <div ref="tableFooterRef">
      <pagination
          class="fle justify-end mt-1.5"
          :total="total"
          :current-page="queryForm.current"
          :page-size="queryForm.size"
          :page-sizes="[20,50,100,300,500]"
          layout="total, prev, pager, next, sizes, jumper"
          @update:currentPage="handleUpdateCurrentPage"
          @update:pageSize="handleUpdatePageSize"
      />
    </div>

    <AddOrUpdateRuleDialog
        :add-or-update-rule-visible="addOrUpdateRuleVisible"
        :row-data="ruleData"
        @update:addOrUpdateRuleVisible="addOrUpdateRuleVisible = $event"
        @refreshData="getWelcomeRuleList"
    />

    <ChannelAccountDialog
        :channel-dialog-visible="channelDialogVisible"
        :row-data="selectedChannelRow"
        @update:channelDialogVisible="channelDialogVisible = $event"
    />
  </div>
</template>