<script setup>
import {updateSensitiveWords, getSensitiveWordsDetail} from "@/api/monitorWord.js";

const props = defineProps({
  editMonitorWordVisible: Boolean,
  rowData: Object
})
const emits = defineEmits(['update:editMonitorWordVisible', 'refresh'])

watch(() => props.editMonitorWordVisible, (newVal) => {
  if (newVal && props.rowData) {
    getDetailData()
  }
})

const formRef = ref()
const form = ref({
  id: null,
  word: null, // 敏感词
  matchType: 2, // 匹配方式 1-精准匹配 2-模糊匹配
  sendRule: 1, // 发送规则 1-原词发送 2-脱敏处理 3-不发送
  needManualProcessing: 1, // 是否需人工处理 0-否 1-是
})

// 如果是编辑，先获取详情
const getDetailData = async () => {
  try {
    const res = await getSensitiveWordsDetail({id: props.rowData.id})
    if (res.status === 0) {
      form.value = {
        id: res.data.id,
        word: res.data.word,
        matchType: res.data.matchType,
        sendRule: res.data.sendRule,
        needManualProcessing: res.data.needManualProcessing,
      }
    }
  } catch (e) {
    console.log(e)
  }
}

const handleClose = () => {
  formRef.value.resetFields()
  form.value = {
    id: null,
    word: null,
    matchType: 2,
    sendRule: 1,
    needManualProcessing: 1,
  }
  emits('update:editMonitorWordVisible', false)
}

const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const res = await updateSensitiveWords(form.value)

        if (res.status === 0) {
          ElMessage.success('编辑成功')
          handleClose()
          emits('refresh')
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
      :model-value="editMonitorWordVisible"
      :show-footer="true"
      title="编辑敏感词"
      width="30%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-4 pt-6" :model="form" ref="formRef" label-position="right" label-width="140px">
      <el-form-item label="敏感词：" required>
        <el-input v-model="form.word" :maxlength="10" placeholder="请输入关键字（10字内）"/>
      </el-form-item>

      <el-form-item label="匹配模式：" required>
        <el-radio-group v-model="form.matchType">
          <el-radio :value="2" label="模糊匹配"/>
          <el-radio :value="1" label="精准匹配"/>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="发送规则：" required>
        <el-radio-group v-model="form.sendRule">
          <el-radio :value="1" label="原词发送（不提示发送人）"/>
          <el-radio :value="2" label="脱敏处理（替换成**）"/>
          <el-radio :value="3" label="不发送（并提示发送人）"/>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="是否需人工处理：" required>
        <el-select v-model="form.needManualProcessing" placeholder="请选择" style="width: 100px;">
          <el-option label="是" :value="1"/>
          <el-option label="否" :value="0"/>
        </el-select>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>