<script setup>
import {tenantMaterialAddDirApi, tenantMaterialUpdateNameApi} from "@/api/tenantMaterial.js";
import {ElMessage} from "element-plus";

const props = defineProps({
  dirAndFileDialogVisible: Boolean,
  parentId: [Number, String],
  type: [Number, String],
  name: String,
  id: [Number, String],
  ownerType: [Number, String] // 1: 个人素材库 2: 公共素材库
})

const emit = defineEmits(['update:dirAndFileDialogVisible', 'refresh']);

watch(() => props.dirAndFileDialogVisible, (value) => {
  if (value) {
    nextTick(() => {
      if (props.id) {
        form.value.dirName = props.name
      }
    })
  }
})

const formRef = ref()
const form = ref({
  dirName: '',// 新增目录名称
})
const rules = ref({
  dirName: [
    {required: true, message: '请输入文件夹名称', trigger: 'blur'},
    {min: 1, max: 20, message: '长度在 1 到 20 个字符', trigger: 'blur'},
    {pattern: /^[^\s`~!@#$%^&*()+={}\[\]:;"'<>,?/\\|]+$/, message: '不能包含特殊字符或者空格', trigger: 'blur'}
  ]
})

const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      if (props.id) {
        // 修改文件夹
        try {
          const res = await tenantMaterialUpdateNameApi({
            id: props.id,
            name: form.value.dirName
          })
          if (res.status === 0) {
            ElMessage.success('修改成功')
            emit('refresh')
          }
        } catch (e) {
          console.log(e)
        }
      } else {
        try {
          const res = await tenantMaterialAddDirApi({
            type: props.type,
            parentId: props.parentId,
            name: form.value.dirName,
            owner: props.ownerType === 1 ? 1 : null
          })
          if (res.status === 0) {
            ElMessage.success('新增成功')
            emit('refresh')
          }
        } catch (e) {
          console.log(e)
        }
      }

      emit('update:dirAndFileDialogVisible', false);
      formRef.value.resetFields()
    }
  })
}

const handleClose = () => {
  formRef.value.resetFields()
  emit('update:dirAndFileDialogVisible', false);
}
</script>

<template>
  <CustomDialog
      :model-value="dirAndFileDialogVisible"
      :title="props.id ? '重命名' : '创建文件夹'"
      show-footer
      width="20%"
      show-close-btn-color
      @close="handleClose"
      @confirm="handleConfirm"
      destroy-on-close
  >

    <el-form
        class="px-4 pt-6"
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        @keyup.enter="handleConfirm"
    >
      <el-form-item label="文件夹名称：" prop="dirName">
        <el-input v-model="form.dirName" placeholder="请输入文件夹名称"/>
      </el-form-item>
    </el-form>

  </CustomDialog>
</template>

<style lang="scss" scoped>
:deep(.el-input__inner) {
  line-height: 36px;
}
</style>
