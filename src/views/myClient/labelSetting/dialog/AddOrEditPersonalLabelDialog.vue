<script setup>
import {ElMessage} from "element-plus";
import {addUserTag, updateUserTag} from "@/api/userTag.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

const tenantAccountStore = useTenantAccountStore()

const props = defineProps({
  addOrEditLabelVisible: Boolean,
  rowData: Object,
})

const emit = defineEmits(['update:addOrEditLabelVisible', 'refreshData'])

const formRef = ref(null)
const form = ref({
  owner: null,
  tagText: null,
})
const rules = {
  tagText: [
    {required: true, message: '请输入标签名称', trigger: 'blur'},
    {min: 1, max: 12, message: '标签名称长度在 1 到 12 个字符', trigger: 'blur'},
    {pattern: /^\S+$/, message: '标签名称不能包含空格', trigger: 'blur'},
  ],
}

watch(() => props.addOrEditLabelVisible, (newVal) => {
  if (newVal) {
    form.value.owner = tenantAccountStore.userInfo.id
    if (props.rowData) {
      form.value.tagText = props.rowData.tagText
    }
  }
})

const handleClose = () => {
  form.value = {
    owner: null,
    tagText: null,
  }
  formRef.value.resetFields()
  emit('update:addOrEditLabelVisible', false)
}

const handleSubmit = () => {
  formRef.value.validate(async valid => {
    if (valid) {
      try {
        let res
        if (props.rowData) {
          form.value.id = props.rowData?.id
        }
        props.rowData ? res = await updateUserTag(form.value) : res = await addUserTag(form.value)
        if (res.status === 0) {
          ElMessage.success(`${props.group ? '编辑' : '新增'}标签成功`)
          emit('refreshData')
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
      :model-value="addOrEditLabelVisible"
      :show-footer="true"
      show-success-footer
      :title="`${props.rowData ? '编辑' : '新增'}标签`"
      show-close-btn-color
      width="30%"
      @close="handleClose"
      @confirm="handleSubmit"
      destroy-on-close
  >
    <el-form
        class="px-4 pt-8"
        ref="formRef"
        :model="form"
        :rules="rules"
        @submit.prevent.stop="handleSubmit"
    >
      <el-form-item label="标签名称：" prop="tagText">
        <el-input v-model="form.tagText" :maxlength="12" placeholder="请输入标签名称"></el-input>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>

<style scoped lang="scss">

</style>
