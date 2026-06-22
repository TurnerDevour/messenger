<script setup>
import {ElMessage} from "element-plus";
import {setInstagramUserRemarkName} from "@/api/instagramUser.js";

const props = defineProps({
  editRemarkVisible: Boolean,
  remarkData: Object
});

const emit = defineEmits(['update:editRemarkVisible', 'refreshData']);

const formRef = ref()
const form = ref({
  remarkName: ''
})
const rules = ref({
  remarkName: [
    {required: true, message: '请输入备注名', trigger: 'blur'},
    {min: 1, max: 10, message: '长度在 1 到 20 个字符之间', trigger: 'blur'},
    {pattern: /^[\u4e00-\u9fa5a-zA-Z0-9_-]+$/, message: '只能输入中/英文、数字、中划线和下划线', trigger: 'blur'}
  ]
})

watch(() => props.editRemarkVisible, (val) => {
  if (val) {
    form.value.remarkName = props.remarkData.remarkName
  }
})


const handleClose = () => {
  emit('update:editRemarkVisible', false)
  formRef.value.resetFields()
}

const handleSubmit = async () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      const res = await setInstagramUserRemarkName({
        id: props.remarkData.id,
        remarkName: form.value.remarkName
      })

      if (res.status === 0) {
        ElMessage.success('修改成功')
        handleClose()
        emit('refreshData')
        formRef.value.resetFields()
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="editRemarkVisible"
      title="修改备注名"
      width="22%"
      @close="handleClose"
      @confirm="handleSubmit"
  >
    <el-form
        class="px-4 mt-8"
        :model="form"
        :rules="rules"
        ref="formRef"
        @submit="handleSubmit"
    >
      <el-form-item label="备注名：" prop="remarkName">
        <el-input v-model="form.remarkName" :maxlength="10" placeholder="请输入" clearable/>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>

<style scoped lang="scss">
:deep(.el-input__inner) {
  height: 32px;
  line-height: 32px;
}
</style>
