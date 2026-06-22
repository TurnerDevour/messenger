<script setup>
import SingleImageUploader from '@/components/SingleImageUploader/index.vue'
import {addPaymentWhiteList, scannerQRCode, updatePaymentWhiteList} from "@/api/violation.js";

const props = defineProps({
  rowData: Object,
  addOrEditWhiteListVisible: Boolean,
})
const emits = defineEmits(['update:addOrEditWhiteListVisible', 'refresh'])

watch(() => props.addOrEditWhiteListVisible, (newVal) => {
  if (newVal) {
    if (props.rowData) {
      if (props.rowData.imageUrl) {
        paymentTypeValue.value = 1
      } else {
        paymentTypeValue.value = 2
      }
      form.value.imageTempPath = props.rowData.imageUrl
      form.value.paymentLink = props.rowData.paymentLink
    }
  }
})


const paymentTypeValue = ref(1) // 收款码类型 1-上传图片 2-输入链接地址
const formRef = ref()
const form = ref({
  imageTempPath: null,
  paymentLink: null
})

// 上传头像成功后回传给父组件
const updateImageUrlCb = (imageUrl) => {
  form.value.imageTempPath = imageUrl
  if (imageUrl) {
    formRef.value.clearValidate('imageTempPath')
    scanQrCodeContent(imageUrl)
  }
}

// 识别二维码内容
const scanQrCodeContent = async (imageUrl) => {
  try {
    const res = await scannerQRCode({imageTempPath: imageUrl})
    if (res.status === 0) {
      form.value.paymentLink = res.data
    }
  } catch (e) {
    console.log(e)
  }
}


const rules = ref({
  imageTempPath: [
    {required: paymentTypeValue.value === 1, message: '请上传收款码图片', trigger: 'change'},
  ],
  paymentLink: [
    {required: true, message: '请输入链接地址', trigger: 'change'},
  ],
})

// 收款码类型变化
const handlePaymentTypeChange = (val) => {
  resetForm()
}

// 重置表单
const resetForm = () => {
  formRef.value.resetFields()
  form.value = {
    imageTempPath: null,
    paymentLink: null
  }
}

const handleClose = () => {
  resetForm()
  emits('update:addOrEditWhiteListVisible', false)
}

const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {

      try {
        const apiFunc = props.rowData ? updatePaymentWhiteList : addPaymentWhiteList
        const payload = props.rowData
            ? {id: props.rowData.id, imageTempPath: form.value.imageTempPath, paymentLink: form.value.paymentLink}
            : {imageTempPath: form.value.imageTempPath, paymentLink: form.value.paymentLink}

        const res = await apiFunc(payload)
        if (res.status === 0) {
          ElMessage.success(props.rowData ? '修改白名单成功' : '新增白名单成功')
          emits('refresh')
          handleClose()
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
      :model-value="addOrEditWhiteListVisible"
      :show-footer="true"
      title="新增白名单"
      width="35%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-4 py-2" ref="formRef" :model="form" :rules="rules" label-width="130px" label-position="right">
      <el-form-item label="收款码类型：" required>
        <el-radio-group v-model="paymentTypeValue" @change="handlePaymentTypeChange">
          <el-radio :value="1">上传图片</el-radio>
          <el-radio :value="2">输入链接</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="paymentTypeValue === 1" label="图片：" prop="imageTempPath">
        <SingleImageUploader
            v-model="form.imageTempPath"
            @update:modelValue="updateImageUrlCb"
        />
      </el-form-item>
      <el-form-item label="链接地址：" prop="paymentLink" required>
        <el-input
            type="textarea"
            :rows="5"
            resize="none"
            v-model="form.paymentLink"
            :placeholder="paymentTypeValue === 2 ? '请将收款码链接或地址粘贴到此处' : '上传图片后，系统自动解析链接（可修改）'"
        />
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>