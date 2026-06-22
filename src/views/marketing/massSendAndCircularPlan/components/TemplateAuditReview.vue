<script setup>
import {CircleCloseFilled, Loading, SuccessFilled, WarningFilled} from "@element-plus/icons-vue";
import OverflowTooltip from "@/components/OverflowTooltip/index.vue";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {staticFileUrl} from "@/utils/config.js";

const props = defineProps({
  detectionStatus: {
    type: Number,
    default: 1
  },
  loading: {
    type: Boolean,
    default: false
  },
  rows: {
    type: Array,
    default: () => []
  },
  totalCustomerNum: {
    type: [Number, String],
    default: undefined
  },
  showRemoveAction: {
    type: Boolean,
    default: true
  },
  autoRemoveUnapproved: {
    type: Boolean,
    default: true
  },
  removeButtonText: {
    type: String,
    default: '一键移除不通过的主页'
  },
  resultDescription: {
    type: String,
    default: '审核结果已出，可移除不通过主页后继续点击【提交任务】；若需切换模版，可点击【返回上一步】'
  },
  selectedCustomerList: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['remove-unapproved', 'update:auto-remove-unapproved'])
const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const tableWrapperRef = ref()
const summaryFooterRef = ref()
const actionFooterRef = ref()
const footerSafeAreaRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [summaryFooterRef, actionFooterRef, footerSafeAreaRef],
  minHeight: 180,
})

const statusCounts = computed(() => {
  return props.rows.reduce((acc, item) => {
    if (item.status === 'APPROVED') {
      acc.approved++
    } else if (item.status === 'PENDING') {
      acc.pending++
    } else {
      acc.rejected++
    }
    return acc
  }, {approved: 0, pending: 0, rejected: 0})
})

const resolvedTotalCustomerNum = computed(() => {
  if (props.totalCustomerNum !== undefined) {
    return props.totalCustomerNum
  }

  return props.rows.reduce((total, item) => {
    const customerNum = Number(item.customerNum)
    return Number.isFinite(customerNum) ? total + customerNum : total
  }, 0)
})

const displayCustomerNum = (customerNum) => {
  if (customerNum === 0 || customerNum === '0') {
    return customerNum
  }

  return customerNum ?? '按条件动态计算'
}

const handleAutoRemoveUnapprovedChange = async (checked) => {
  if (checked) {
    emit('update:auto-remove-unapproved', true)
    return
  }

  try {
    await ElMessageBox.confirm(
        '取消后，点击【提交任务】时将不会自动清除模版不通过的主页，是否确认取消？',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
    )
    emit('update:auto-remove-unapproved', false)
  } catch (e) {
    // 用户取消时保持原状态不变
  }
}
</script>

<template>
  <div class="box-border flex h-full min-h-0 w-full flex-col overflow-hidden px-4">
    <div ref="pageControlsRef" class="flex shrink-0 items-center">
      <div class="w-14 h-14 flex items-center">
        <img v-if="detectionStatus === 1" class="w-14 h-14" src="@/assets/images/mass_detection.png" alt=""/>
        <img v-else class="w-14 h-14" src="@/assets/images/mass_detection_result.png" alt=""/>
      </div>
      <div class="flex flex-col justify-center ml-4 gap-y-1.5">
        <template v-if="detectionStatus === 1">
          <span class="text-black">群发内容检测中，请勿关闭本页面…</span>
          <span class="text-gray-400 text-xs">Meta官方正在对本次发送内容进行审核（历史模版会自动通过），预计需要5秒～60秒，途中请勿关闭本页面。</span>
        </template>
        <template v-else>
          <span class="text-black">模版审核结果</span>
          <span class="text-gray-400 text-xs">{{ resultDescription }}</span>
        </template>
      </div>
    </div>

    <div ref="tableWrapperRef" class="mt-4 flex-1 min-h-0 overflow-hidden">
      <el-table
          v-loading="loading"
          :data="rows"
          border
          stripe
          style="width: 100%;"
          :height="tableViewHeight"
      >
        <el-table-column align="center" label="序号" type="index" width="55"/>
        <el-table-column align="center" label="公共主页">
          <template #default="{row}">
            <div class="flex justify-center items-center gap-2">
              <div>
                <el-avatar :src="staticFileUrl + row.avatar" size="default" shape="circle">
                  <img src="https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png" alt="头像" class="w-10 h-10 rounded-full"/>
                </el-avatar>
              </div>

              <div class="flex flex-col items-start">
                <OverflowTooltip
                    :text="row.fbPageName"
                    :use-cell-width="true"
                    :offset="56"
                    placement="top"
                />
                <span class="text-[#999] text-xs">{{ row.fbPageId }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="" align="center" label="群发客户数" show-overflow-tooltip>
          <template #default="{row}">
            <div class="flex items-center justify-center">
              <el-text underline="never" class="truncate" style="color: #5861FE;">{{ displayCustomerNum(row.customerNum) }}</el-text>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="" align="center" label="Meta模版" show-overflow-tooltip>
          <template #default="{row}">
            <el-tag v-if="row.metaTemplateName" type="info">{{ row.metaTemplateName }}</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="" align="center" label="审核结果" show-overflow-tooltip>
          <template #default="{row}">
            <el-link v-if="row.status === 'APPROVED'" underline="never" type="success">
              <el-icon>
                <SuccessFilled/>
              </el-icon>
              <span>通过</span>
            </el-link>

            <el-link v-else-if="row.status === 'PENDING'" underline="never" type="info">
              <el-icon class="is-loading">
                <Loading/>
              </el-icon>
              <span>审核中</span>
            </el-link>

            <el-link v-else-if="row.status === 'REJECTED'" underline="never" type="danger">
              <el-icon class="is-loading">
                <CircleCloseFilled/>
              </el-icon>
              <span>审核不通过</span>
              <el-tooltip
                  class="box-item"
                  effect="dark"
                  :content="row.auditErrorMsg"
                  placement="top"
              >
                <el-icon class="ml-1 flex items-center cursor-pointer" :size="14" color="#999">
                  <WarningFilled/>
                </el-icon>
              </el-tooltip>
            </el-link>

            <el-link v-else-if="row.status === 'FAILED' || row.status === null" underline="never" type="danger">
              <el-icon>
                <CircleCloseFilled/>
              </el-icon>
              <span>审核失败</span>
              <el-tooltip
                  class="box-item"
                  effect="dark"
                  :content="row.auditErrorMsg"
                  placement="top"
              >
                <el-icon class="ml-1 flex items-center cursor-pointer" :size="14" color="#999">
                  <WarningFilled/>
                </el-icon>
              </el-tooltip>
            </el-link>
          </template>
        </el-table-column>
      </el-table>
    </div>
    <div ref="summaryFooterRef" class="w-full shrink-0 h-11 flex items-center border-r border-l border-b border bg-[#F9F9F9] px-4">
      <div class="flex-1">客户总数：{{ resolvedTotalCustomerNum }}</div>
      <div>
        <span>主页数量{{ rows.length }}</span>
        <span>（通过：{{ statusCounts.approved }}，审核中：{{ statusCounts.pending }}，</span>
        <span>不通过：</span>
        <span class="text-danger">{{ statusCounts.rejected }}）</span>
      </div>
    </div>
    <div v-if="showRemoveAction" ref="actionFooterRef" class="mt-2 w-full shrink-0 flex items-center justify-between gap-4">
      <el-checkbox
          :model-value="autoRemoveUnapproved"
          @change="handleAutoRemoveUnapprovedChange"
      >
        自动清除模版不通过的主页
      </el-checkbox>
      <el-button plain @click="emit('remove-unapproved')">{{ removeButtonText }}</el-button>
    </div>
    <div ref="footerSafeAreaRef" class="h-[76px] w-full shrink-0"></div>
  </div>
</template>

<style scoped lang="scss">
</style>

