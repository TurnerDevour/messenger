<script setup>
import {addOrUpdateCronyGroup} from "@/api/cronyGroup.js";
import {ElMessage} from "element-plus";

const props = defineProps({
  addOrEditGroupVisible: Boolean,
  group: Object
})
const emit = defineEmits(['update:addOrEditGroupVisible', 'refreshData'])

const formRef = ref()
const form = ref({
  groupName: null
})
const rules = {
  groupName: [
    {required: true, message: '请输入分组名称', trigger: 'blur'},
    {min: 2, max: 10, message: '长度在 2 到 10 个字符之间', trigger: 'blur'},
    {pattern: /^[\u4e00-\u9fa5a-zA-Z0-9-_]+$/, message: '分组名称只能包含中文、字母、数字、中划线、下划线', trigger: 'blur'}
  ]
}

watch(() => props.addOrEditGroupVisible, (newVal) => {
  if (newVal) {
    if (props.group) {
      form.value.groupName = props.group.groupName
    } else {
      form.value.groupName = null
      form.value.id = null
    }
  }
})

const handleClose = () => {
  formRef.value.resetFields()
  emit('update:addOrEditGroupVisible', false)
}

const loading = ref(false)
const handleConfirm = () => {
  formRef.value.validate(async valid => {
    if (valid) {
      loading.value = true
      try {
        if (props.group) {
          form.value.id = props.group?.id
        }
        const res = await addOrUpdateCronyGroup(form.value)
        if (res.status === 0) {
          ElMessage.success(`${props.group ? '编辑' : '新增'}分组成功`)
          emit('refreshData')
          handleClose()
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
      :model-value="addOrEditGroupVisible"
      :show-footer="true"
      show-success-footer
      :title="`${props.group ? '编辑' : '新增'}分组`"
      :confirm-loading="loading"
      show-close-btn-color
      width="30%"
      @close="handleClose"
      @confirm="handleConfirm"
      destroy-on-close
  >
    <el-form
        class="px-4 pt-8"
        ref="formRef"
        :model="form"
        :rules="rules"
        @submit.prevent="handleConfirm"
    >
      <el-form-item label="分组名称：" prop="groupName">
        <el-input v-model="form.groupName" placeholder="请输入分组名称"/>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>
