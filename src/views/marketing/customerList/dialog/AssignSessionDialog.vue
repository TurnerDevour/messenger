<script setup>
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {assignSession} from "@/api/fans.js";
import {ElMessage} from "element-plus";

const props = defineProps({
  selectionList: Array,
  assignSessionVisible: Boolean
})
const emit = defineEmits(['update:assignSessionVisible', 'refresh'])

watch(() => props.assignSessionVisible, (val) => {
  if (val) {
    getSubAccountList()
  }
})

const formRef = ref()
const form = ref({
  cronyOwner: null,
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
      const ownerSet = new Set(
          props.selectionList.map(el => el?.accountName).filter(v => v !== null && v !== undefined)
      )
      subAccountList.value = res.data.records.filter(item => !ownerSet.has(item.accountName))
    }
  } catch (e) {
    console.log(e)
  }
}

const handleClose = () => {
  formRef.value.resetFields()
  emit('update:assignSessionVisible', false)
}

const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      const res = await assignSession({
        allocationType: 1,
        fansIds: props.selectionList.map(item => item.sessionId),
        fansOwner: form.value.cronyOwner
      })

      if (res.status === 0) {
        handleClose()
        emit('refresh')
        ElMessage.success('分配成功')
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="assignSessionVisible"
      :show-footer="true"
      title="分配会话"
      width="25%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-5" ref="formRef" :model="form" :rules="rules" label-position="top">
      <el-form-item prop="cronyOwner">
        <template #label>
          <span class="w-full">
            已选择 <span class="text-[#5861FE] text-base">{{ selectionList.length }}</span> 个会话，分配给：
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
