<script setup>
import {ElMessage} from "element-plus";
import emitter from "@/hooks/useEventBus.js";
import {SEND_FAIL, SEND_NEW_MSG, SEND_SUCCESS} from "@/utils/EventConfig.js";
import {createMessageContent} from "@/utils/createMessage.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useSpecialUserMode} from "@/hooks/useSpecialUserMode.js";

const sessionStore = useSessionStore()
const tenantAccountStore = useTenantAccountStore()
const isSpecialUserMode = useSpecialUserMode(tenantAccountStore)

const props = defineProps({
  humanAgentVisible: Boolean
})
const emit = defineEmits(['update:humanAgentVisible'])

const formRef = ref()
const form = ref({
  message: '',
  tagType: 'HUMAN_AGENT'
})
const rules = ref({
  message: [
    {required: true, message: '请输入消息内容', trigger: 'blur'}
  ]
})

const loading = ref(false)
const handleSendMessage = async () => {

  const messageContent = createMessageContent({
    tenantAccountStore,
    sessionStore,
    content: `${form.value.message.trim()}`,
    msgType: "text",
    otherContent: null
  })
  emitter.emit(SEND_NEW_MSG, messageContent)

  loading.value = true
  try {
    const res = await sessionStore.sendMsg(form.value.message, form.value.tagType)
    if (res.status === 0) {
      ElMessage.success('消息发送成功')
      emitter.emit(SEND_SUCCESS);
    } else {
      emitter.emit(SEND_FAIL);
    }

    handleClose()
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}


// 关闭弹窗
const handleClose = () => {
  form.value.message = ''
  formRef.value.resetFields()
  emit('update:humanAgentVisible', false)
}
</script>

<template>
  <CustomDialog
      :model-value="humanAgentVisible"
      :show-footer="false"
      show-close-btn-color
      width="30%"
      @close="handleClose"
  >

    <div class="p-3">
      <el-form :model="form" :rules="rules" ref="formRef">
        <el-form-item
            label-position="top"
            label="正在使用HUMAN_AGENT标签对用户发送消息："
            prop="message">
          <el-input
              ref="editAreaRef"
              v-model="form.message"
              type="textarea"
              :rows="8"
              placeholder="请输入消息内容"
              :maxlength="500"
              resize="none"
          />
        </el-form-item>
      </el-form>

      <div class="w-full flex justify-end mt-2">
        <el-button
            type="primary"
            :disabled="!form.message"
            :loading="loading"
            @click="handleSendMessage"
        >
          <template #icon>
            <div class="w-5 h-5">
              <img class="w-full h-full" src="@/assets/images/send-message.png" alt="">
            </div>
          </template>
          <div>{{ isSpecialUserMode ? 'Send' : '发送' }}</div>
        </el-button>
      </div>
    </div>

  </CustomDialog>
</template>
