<script setup>
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {assignSession} from "@/api/fans.js";
import {ElMessage} from "element-plus";

const props = defineProps({
  selectionList: Array,
  selectedCount: {
    type: Number,
    default: 0,
  },
  queryCondition: {
    type: Object,
    default: null,
  },
  assignSessionVisible: Boolean
})
const emit = defineEmits(['update:assignSessionVisible', 'refreshData'])

watch(() => props.assignSessionVisible, (val) => {
  if (val) {
    getSubAccountList()
    form.value.queryCondition = props.queryCondition ? {...props.queryCondition} : null
    form.value.limit = props.queryCondition ? props.selectedCount : 0
  }
})

const formRef = ref()
const form = ref({
  cronyOwner: null,
  queryCondition: null, // 模糊查询条件
  limit: 0, // 查询数量限制
})
const rules = ref({
  cronyOwner: [
    {required: true, message: '请选择所属客服', trigger: 'change'}
  ]
})

// 获取子账号列表
const subAccountList = ref([])
const getSubAccountList = async () => {
  const res = await getSubAccountPageApi({
    enableStatus: true,
    page: {current: 1, size: 9999}
  })
  try {
    if (res.status === 0) {
      subAccountList.value = res.data.records
    }
  } catch (e) {
    console.log(e)
  }
}

const handleClose = () => {
  if (formRef.value) {
    formRef.value.resetFields()
  }
  form.value.cronyOwner = null
  form.value.queryCondition = null
  form.value.limit = 0
  emit('update:assignSessionVisible', false)
}

const loading = ref(false)
const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const payload = {
          allocationType: 1,
          fansOwner: form.value.cronyOwner,
          queryCondition: form.value.queryCondition,
          limit: form.value.limit,
        }

        if (!form.value.queryCondition) {
          payload.fansIds = (props.selectionList || []).map(item => item.id)
        }

        const res = await assignSession(payload)

        if (res.status === 0) {
          handleClose()
          emit('refreshData')
          ElMessage({
            message: '操作成功，请勿重复操作，等待后台数据自动更新中',
            type: 'success',
            duration: 5000
          })
        }
      } catch (e) {
        console.log(e)
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="assignSessionVisible"
      :show-footer="true"
      :destroy-on-close="true"
      :confirm-loading="loading"
      title="分配会话"
      width="25%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-5 pt-5" ref="formRef" :model="form" :rules="rules" label-position="top">
      <el-form-item prop="cronyOwner">
        <template #label>
          <span class="w-full">
            已选择 <span class="text-[#5861FE] text-base">{{ selectedCount }}</span> 个会话，分配给：
          </span>
        </template>
        <el-select v-model="form.cronyOwner" placeholder="请选择会话" clearable style="width: 100%;">
          <el-option
              v-for="item in subAccountList"
              :key="item.id"
              :label="`${item.employeeName}（今日新会话：${item.sessionDayQty}，当前会话：${item.sessionTotalQty}）`"
              :value="item.id"
          >
            <span>{{ item.employeeName }}</span>
            <span>（今日新会话：{{ item.sessionDayQty }}，当前会话：{{ item.sessionTotalQty }}）</span>
          </el-option>
        </el-select>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>