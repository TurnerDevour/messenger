<script setup>
import {addOrUpdateSubAccountApi, getSubAccountApi} from "@/api/tenantAccount.js";
import {ElMessage} from "element-plus";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

const props = defineProps({
  selectedRows: Array,
  batchSetPermissionVisible: Boolean,
})
const emit = defineEmits(['update:batchSetPermissionVisible', 'refreshData'])

const tenantAccountStore = useTenantAccountStore()

watch(() => props.batchSetPermissionVisible, (newValue) => {
  if (newValue) {

  }
})

const formRef = ref()
const form = ref({
  permShift: 0, // 转移会话权限
  permClaimSession: 0, // 会话认领权限
  permMass: 0, // 群发权限
  permSetpwd: 0, // 设置密码权限
  permAuthorizedLogin: 0, // 集成账号
  permChannelUsersCus: 0, // 查看客户列表
  permTemplate: 0, // 群发模版管理权限
})

const handleClose = () => {
  formRef.value.resetFields()
  form.value = {
    permShift: 0,
    permClaimSession: 0,
    permMass: 0,
    permSetpwd: 0,
    permAuthorizedLogin: 0,
    permChannelUsersCus: 0,
    permTemplate: 0,
  }
  emit('update:batchSetPermissionVisible', false)
}

const submitLoading = ref(false)
const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      let successCount = 0;
      let failCount = 0;
      for (const row of props.selectedRows) {
        try {
          const res = await addOrUpdateSubAccountApi({
            id: row.id,
            ...form.value
          });

          if (res?.status === 0) successCount += 1;
          else failCount += 1;
        } catch (e) {
          submitLoading.value = false
          failCount += 1;
        }
      }

      if (successCount > 0) ElMessage.success(`设置权限成功 ${successCount} 个`);
      if (failCount > 0) ElMessage.error(`设置权限失败 ${failCount} 个`);

      submitLoading.value = false
      emit('refreshData')
      handleClose()
      await tenantAccountStore.getUserInfoStorage()
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="batchSetPermissionVisible"
      title="批量设置权限"
      :confirm-loading="submitLoading"
      width="50%"
      @close="handleClose"
      @confirm="handleSubmit"
      destroy-on-close
  >
    <el-form class="mt-8 mx-8" ref="formRef" :model="form">
      <el-form-item label="客服权限（可多选）：">
        <div class="flex flex-wrap w-full">
          <el-checkbox
              v-model="form.permShift"
              :true-value="1"
              :false-value="0"
              name="permShift"
          >
            转移会话
          </el-checkbox>
          <el-checkbox
              v-model="form.permTemplate"
              :true-value="1"
              :false-value="0"
              name="permTemplate"
          >
            群发模版管理
          </el-checkbox>
          <el-checkbox
              v-model="form.permMass"
              :true-value="1"
              :false-value="0"
              name="permMass"
          >
            客户群发
          </el-checkbox>
          <el-checkbox
              v-model="form.permClaimSession"
              :true-value="1"
              :false-value="0"
              name="permClaimSession"
          >
            主动领取会话
          </el-checkbox>
          <el-checkbox
              v-model="form.permSetpwd"
              :true-value="1"
              :false-value="0"
              name="permSetpwd"
          >
            设置密码
          </el-checkbox>
          <el-checkbox
              v-model="form.permAuthorizedLogin"
              :true-value="1"
              :false-value="0"
              name="permAuthorizedLogin"
          >
            集成帐号
          </el-checkbox>
          <el-checkbox
              v-model="form.permChannelUsersCus"
              :true-value="1"
              :false-value="0"
              name="permChannelUsersCus"
          >
            查看客户列表
          </el-checkbox>
        </div>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>
