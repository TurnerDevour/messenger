<script setup>
import {getAccountSettings, updateAccountSettings} from "@/api/tenantAccount.js";
import {ElMessage} from "element-plus";
import {useUserConfigStore} from "@/store/modules/useUserConfigStore.js";

const userConfigStore = useUserConfigStore()

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:visible'])

const buildDefaultForm = () => ({
  showRemarkName: 1,
  showCustomerTags: 1,
  showSocialAccount: 1,
  showCsrName: 1,
})

const applyFormSettings = (settings = {}) => {
  form.value = {
    ...buildDefaultForm(),
    ...settings,
  }
}

watch(() => props.visible, (newVal) => {
  if (newVal) {
    getPreferenceSetting()
  }
})

const form = ref(buildDefaultForm())

// 获取偏好设置
const getPreferenceSetting = async () => {
  try {
    const res = await getAccountSettings()
    if (res.status === 0) {
      applyFormSettings(res.data)
      userConfigStore.setSessionListDisplaySettings(res.data)
    }
  } catch (e) {
    console.error(e)
  }
}

// 更新偏好设置
const loading = ref(false)
const handleConfirm = async () => {
  loading.value = true
  try {
    const res = await updateAccountSettings(form.value)
    if (res.status === 0) {
      userConfigStore.setSessionListDisplaySettings(form.value)
      ElMessage.success('设置更新成功')
      handleClose()
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

const handleClose = () => {
  emit('update:visible', false)
}
</script>

<template>
  <CustomDialog
      :model-value="visible"
      title="列表设置"
      :show-footer="true"
      width="15%"
      :confirm-loading="loading"
      show-close-btn-color
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <div class="flex justify-center">
      <div class="flex flex-col pt-4">
        <el-checkbox
            v-model="form.showRemarkName"
            :true-value="1"
            :false-value="0"
            name="showRemarkName"
        >
          优先展示客户备注名
        </el-checkbox>
        <el-checkbox
            v-model="form.showCustomerTags"
            :true-value="1"
            :false-value="0"
            name="showCustomerTags"
        >
          展示客户标签
        </el-checkbox>
        <el-checkbox
            v-model="form.showSocialAccount"
            :true-value="1"
            :false-value="0"
            name="showSocialAccount"
        >
          展示社媒账号
        </el-checkbox>
        <el-checkbox
            v-model="form.showCsrName"
            :true-value="1"
            :false-value="0"
            name="showCsrName"
        >
          展示接待客服名
        </el-checkbox>
      </div>
    </div>
  </CustomDialog>
</template>
