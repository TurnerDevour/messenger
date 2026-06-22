<script setup>
import {addOrUpdateTextscript, getTextscriptList} from "@/api/tenantTextscript.js";
import {ElMessage} from "element-plus";
import {useSessionStore} from "@/store/modules/useSessionStore.js";

const sessionStore = useSessionStore()

const props = defineProps({
  selectTextscriptVisible: Boolean,
  ownerType: [Number, String],
  textscriptContent: String,
})
const emit = defineEmits(['update:selectTextscriptVisible'])

const textscriptGroupList = ref([])
const formRef = ref()
const form = ref({
  textscriptGroup: ''
})
const rules = ref({
  textscriptGroup: [
    {required: true, message: '请选择话术分组', trigger: 'blur'}
  ]
})

//获取个人、公共话术列表
const getDataList = async () => {
  const res = await getTextscriptList({
    owner: props.ownerType === 1 ? 1 : null,
    typeId: null,
    keyTxt: null
  })
  if (res.status === 0) {
    textscriptGroupList.value = res.data.map(item => {
      return {
        id: item.id,
        name: item.name
      }
    })
  }
}


watch(() => props.selectTextscriptVisible, (val) => {
  if (val) {
    getDataList()
  }
})


// 确定
const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      const res = await addOrUpdateTextscript({
        textscriptTypeId: form.value.textscriptGroup,
        owner: props.ownerType,
        content: encodeURIComponent(props.textscriptContent)
      })
      if (res.status === 0) {
        sessionStore.isSaveChatLibrary = true
        ElMessage.success('添加成功')
        handleClose()
      }
    }
  })
}

const handleClose = () => {
  formRef.value.resetFields()
  emit('update:selectTextscriptVisible', false)
}
</script>

<template>
  <CustomDialog
      :model-value="selectTextscriptVisible"
      show-success-footer
      title="选择话术分组"
      width="30%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-4 pt-8" ref="formRef" :model="form" :rules="rules" label-width="80px">
      <el-form-item label="话术分组" prop="textscriptGroup">
        <el-select v-model="form.textscriptGroup" clearable placeholder="请选择话术分组">
          <el-option
              v-for="item in textscriptGroupList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
          />
        </el-select>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>
