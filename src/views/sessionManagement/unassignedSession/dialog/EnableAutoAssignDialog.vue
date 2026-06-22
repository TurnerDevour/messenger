<script setup>
import {updateTenantInfo} from "@/api/tenantInfo.js";
import {ElMessage} from "element-plus";

const props = defineProps({
  autoAssignVisible: Boolean,
  info: Object
})
const emit = defineEmits(['update:autoAssignVisible', 'refreshData'])

const formRef = ref()
const form = ref({
  sessionAllocType: null // 会话分配类型(1手动分配，2每日接待量最少)
})

watch(() => props.autoAssignVisible, (val) => {
  if (val) {
    form.value.sessionAllocType = props.info.sessionAllocType
  }
})

// 关闭弹窗
const handleClose = () => {
  emit('update:autoAssignVisible', false)
}

// 确定按钮
const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      const res = await updateTenantInfo({
        sessionAllocType: form.value.sessionAllocType
      })

      if (res.status === 0) {
        ElMessage.success('设置成功')
        handleClose()
        emit('refreshData')
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="autoAssignVisible"
      :show-footer="true"
      title="设置"
      width="35%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-5" :model="form" ref="formRef">
      <el-form-item label="自动分配：" prop="sessionAllocType">
        <el-switch
            v-model="form.sessionAllocType"
            active-text="开启"
            inactive-text="关闭"
            :active-value="2"
            :inactive-value="1"
            inline-prompt
            style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
        />
      </el-form-item>

      <el-form-item>
        <el-text type="info">开启后，优先分配给每日接待量最少的客服（不超过每日上限）</el-text>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>