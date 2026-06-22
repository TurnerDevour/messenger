<script setup>
import {addOrUpdateSubAccountApi, getSubAccountApi} from "@/api/tenantAccount.js";
import {ElMessage} from "element-plus";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

const props = defineProps({
  rowData: Object,
  addPermissionVisible: Boolean,
})
const emit = defineEmits(['update:addPermissionVisible', 'refreshData'])

const tenantAccountStore = useTenantAccountStore()

watch(() => props.addPermissionVisible, (newValue) => {
  if (newValue) {
    if (props.rowData) {
      form.value.id = props.rowData?.id

      getPermissionInfo(form.value.id)
    }
  }
})

const formRef = ref()
const form = ref({
  id: null,
  permShift: 0, // 转移会话权限
  permClaimSession: 0, // 会话认领权限
  permMass: 0, // 群发权限
  permSetpwd: 0, // 设置密码
  permAuthorizedLogin: 0, // 集成帐号权限
  permChannelUsersCus: 0, // 查看客户列表权限
  permTemplate: 0, // 群发模版管理权限
})

const getPermissionInfo = async (id) => {
  try {
    const res = await getSubAccountApi({accountId: id})
    if (res.status === 0) {
      form.value.permShift = res.data.permShift
      form.value.permClaimSession = res.data.permClaimSession
      form.value.permMass = res.data.permMass
      form.value.permSetpwd = res.data.permSetpwd
      form.value.permAuthorizedLogin = res.data.permAuthorizedLogin
      form.value.permChannelUsersCus = res.data.permChannelUsersCus
      form.value.permTemplate = res.data.permTemplate
    }
  } catch (e) {
    console.log(e)
  }
}

const handleClose = () => {
  emit('update:addPermissionVisible', false)
}

const submitLoading = ref(false)
const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        submitLoading.value = true
        const res = await addOrUpdateSubAccountApi(form.value)
        if (res.status === 0) {
          ElMessage.success('设置成功')
          emit('refreshData')
          handleClose()
          await tenantAccountStore.getUserInfoStorage()
        }
        submitLoading.value = false
      } catch (e) {
        submitLoading.value = false
        console.log(e)
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="addPermissionVisible"
      title="设置权限"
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
