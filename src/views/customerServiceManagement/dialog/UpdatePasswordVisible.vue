<script setup>
import {addOrUpdateSubAccountApi, updatePwdApi} from "@/api/tenantAccount.js";
import {ElMessage} from "element-plus";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

const tenantAccountStore = useTenantAccountStore()

const props = defineProps({
  rowData: Object,
  showUpdatePwdVisible: Boolean
})
const emit = defineEmits(['update:showUpdatePwdVisible'])

watch(() => props.showUpdatePwdVisible, (newValue) => {
  if (newValue) {
    console.log(props.rowData)
  }
})

const formRef = ref()
const form = ref({
  newPwd: '',
  confirmPwd: ''
})
const rules = ref({
  newPwd: [
    {required: true, message: '请输入新密码', trigger: 'change'},
    {min: 6, max: 20, message: '密码长度为6 - 20 位', trigger: 'change'},
    {pattern: /^[a-zA-Z0-9]+$/, message: '只允许输入数字、字母', trigger: 'change'},
  ],
  confirmPwd: [
    {required: true, message: '请输入确认密码', trigger: 'change'},
    {min: 6, max: 20, message: '密码长度为6 - 20 位', trigger: 'change'},
    {pattern: /^[a-zA-Z0-9]+$/, message: '只允许输入数字、字母', trigger: 'change'},
    {
      validator: (rule, value, callback) => {
        if (form.value.confirmPwd === form.value.newPwd) {
          callback()
        } else {
          callback(new Error('两次输入密码不一致'))
        }
      }, trigger: 'change'
    }
  ],
})


const handleClose = () => {
  form.value = {
    newPwd: '',
    confirmPwd: ''
  }
  formRef.value.resetFields()
  emit('update:showUpdatePwdVisible', false)
}

const handleConfirm = async () => {
  formRef.value.validate(async valid => {
    if (valid) {
      const res = await addOrUpdateSubAccountApi({
        id: props.rowData.id,
        accountPwd: form.value.newPwd
      })
      try {
        if (res.status === 0) {
          ElMessage.success('修改密码成功')
          handleClose()

          if (props.rowData.id === tenantAccountStore.userInfo.id) {
            tenantAccountStore.logout()
          }
        }
      } catch (e) {
        console.log(e)
      }
    }
  })
}

</script>

<template>
  <CustomDialog
      :model-value="showUpdatePwdVisible"
      :show-footer="true"
      title="修改密码"
      width="30%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="p-4" ref="formRef" :model="form" :rules="rules" label-position="right">
      <el-form-item label="新密码：" prop="newPwd">
        <el-input v-model="form.newPwd" :maxlength="20" show-password name="newPwd" autocomplete="new-password"/>
      </el-form-item>
      <el-form-item label="确认密码：" prop="confirmPwd">
        <el-input v-model="form.confirmPwd" :maxlength="20" show-password name="confirmPwd" autocomplete="new-password"/>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>

<style scoped>

</style>
