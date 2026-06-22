<script setup>
import {addSensitiveWords, updateSensitiveWords, getSensitiveWordsDetail} from "@/api/monitorWord.js";
import {CirclePlusFilled, RemoveFilled} from "@element-plus/icons-vue";

const props = defineProps({
  addMonitorWordVisible: Boolean,
  rowData: Object
})
const emits = defineEmits(['update:addMonitorWordVisible', 'refresh'])

const formRef = ref()
const form = ref({
  words: [{key: Date.now(), value: ''}], // 敏感词
  matchType: 2, // 匹配方式 1-精准匹配 2-模糊匹配
  sendRule: 1, // 发送规则 1-原词发送 2-脱敏处理 3-不发送
  needManualProcessing: 1, // 是否需人工处理 0-否 1-是
})

const addMonitorWord = () => {
  if (form.value.words.length >= 50) {
    ElMessage.error('最多添加50个敏感词')
    return
  }

  form.value.words.push({
    key: Date.now(),
    value: '',
  })
}
const removeMonitorWord = (item) => {
  const index = form.value.words.indexOf(item)
  if (form.value.words.length <= 1) {
    ElMessage.error('至少保留一个敏感词')
    return
  }

  if (index !== -1) {
    form.value.words.splice(index, 1)
  }
}

const handleClose = () => {
  formRef.value.resetFields()
  form.value = {
    words: [{key: Date.now(), value: ''}],
    matchType: 2,
    sendRule: 1,
    needManualProcessing: 1,
  }
  emits('update:addMonitorWordVisible', false)
}

const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const res = await addSensitiveWords({
          words: form.value.words.map(item => item.value),
          matchType: form.value.matchType,
          sendRule: form.value.sendRule,
          needManualProcessing: form.value.needManualProcessing,
        })
        if (res.status === 0) {
          ElMessage.success('新增成功')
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
      :model-value="addMonitorWordVisible"
      :show-footer="true"
      title="新增敏感词"
      width="30%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-4 pt-6" :model="form" ref="formRef" label-position="right" label-width="140px">
      <el-form-item
          v-for="(word, index) in form.words"
          :key="word.key"
          :prop="'words.' + index + '.value'"
          :rules="[
                  { required: true, message: '敏感词不能为空', trigger: 'blur'},
                  { max: 10, message: '敏感词不能超过10个字符', trigger: 'blur' },
                  { pattern: /^\S+$/, message: '敏感词不能包含空格', trigger: 'blur' },
                  //不能出现特殊字符（中划线和下划线除外）
                  { pattern: /^[\u4e00-\u9fa5a-zA-Z0-9-_]+$/, message: '敏感词不能包含特殊字符', trigger: 'blur' }
              ]"
          label="敏感词："
      >
        <div class="flex">
          <el-input v-model="word.value" :maxlength="10" placeholder="请输入关键字（10字内）"/>
          <el-link type="primary" underline="never" class="ml-1" @click.prevent="addMonitorWord">
            <el-icon :size="20">
              <CirclePlusFilled/>
            </el-icon>
          </el-link>
          <el-link type="primary" underline="never" class="ml-1" @click.prevent="removeMonitorWord(word)">
            <el-icon :size="20">
              <RemoveFilled/>
            </el-icon>
          </el-link>
        </div>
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