<script setup>
import {ElMessage} from "element-plus";
import {bindChannels, getWelcomeRulePage} from "@/api/welcomeRule.js";

const WELCOME_MESSAGE_ACTION = {
  REPLACE: 'replace',
  CLEAR: 'clear'
}

const props = defineProps({
  batchWelcomeMessageVisible: Boolean,
  selectedPages: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:batchWelcomeMessageVisible', 'refreshData'])

const formRef = ref()
const submitLoading = ref(false)
const listLoading = ref(false)
const welcomeRuleList = ref([])
const form = ref({
  actionType: WELCOME_MESSAGE_ACTION.REPLACE,
  ruleId: null,
})
const rules = {
  ruleId: [
    {
      validator: (_, value, callback) => {
        if (form.value.actionType === WELCOME_MESSAGE_ACTION.CLEAR) {
          callback()
          return
        }

        if (value == null || value === '') {
          callback(new Error('请选择欢迎语'))
          return
        }

        callback()
      },
      trigger: 'change'
    }
  ]
}

const selectedChannelIds = computed(() => props.selectedPages.map(item => item.fbPageId).filter(Boolean))

const getWelcomeRuleList = async () => {
  listLoading.value = true
  try {
    const res = await getWelcomeRulePage({
      current: 1,
      size: 9999,
    })
    if (res.status === 0) {
      welcomeRuleList.value = res.data?.records || []
    }
  } catch (e) {
    console.log(e)
  } finally {
    listLoading.value = false
  }
}

watch(() => props.batchWelcomeMessageVisible, async (visible) => {
  if (!visible) {
    return
  }

  form.value.actionType = WELCOME_MESSAGE_ACTION.REPLACE
  form.value.ruleId = null
  await getWelcomeRuleList()
})

watch(() => form.value.actionType, (value) => {
  if (value === WELCOME_MESSAGE_ACTION.CLEAR) {
    form.value.ruleId = null
    formRef.value?.clearValidate?.('ruleId')
  }
})

const handleClose = () => {
  formRef.value?.resetFields()
  welcomeRuleList.value = []
  emit('update:batchWelcomeMessageVisible', false)
}

const handleConfirm = () => {
  formRef.value.validate(async valid => {
    if (!valid) {
      return
    }

    submitLoading.value = true
    try {
      const res = await bindChannels({
        ruleId: form.value.actionType === WELCOME_MESSAGE_ACTION.REPLACE ? form.value.ruleId : null,
        channelIds: selectedChannelIds.value,
      })

      if (res.status === 0) {
        ElMessage.success('欢迎语设置成功')
        handleClose()
        emit('refreshData')
      }
    } catch (e) {
      console.log(e)
    } finally {
      submitLoading.value = false
    }
  })
}
</script>

<template>
  <CustomDialog
      title="批量设置欢迎语"
      width="25%"
      :model-value="batchWelcomeMessageVisible"
      :confirm-loading="submitLoading"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <div class="px-4 pt-6">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item>
          <template #label>
            <span class="w-full">
              已选择 <span class="text-[#5861FE] text-base">{{ selectedChannelIds.length }}</span> 个社媒账号：
            </span>
          </template>

          <el-radio-group v-model="form.actionType" class="welcome-message-action-group">
            <el-radio :value="WELCOME_MESSAGE_ACTION.REPLACE">
              <span>设置（</span>
              <span class="text-[#F56C6C]">替换</span>
              <span>）欢迎语</span>
            </el-radio>
            <el-radio :value="WELCOME_MESSAGE_ACTION.CLEAR">清除所有欢迎语</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item v-if="form.actionType === WELCOME_MESSAGE_ACTION.REPLACE" prop="ruleId">
          <el-select
              v-model="form.ruleId"
              v-loading="listLoading"
              clearable
              filterable
              placeholder="请选择"
              style="width: 100%"
          >
            <el-option
                v-for="item in welcomeRuleList"
                :key="item.id"
                :label="item.ruleName"
                :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-form>

      <div class="text-xs text-[#909399] mt-2">
        提示：选择“<span class="text-[#5861FE]">清除所有欢迎语</span>”后，将清空所选主页的私信欢迎语。
      </div>
    </div>
  </CustomDialog>
</template>

<style scoped lang="scss">
.welcome-message-action-group {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: nowrap;
}
</style>

