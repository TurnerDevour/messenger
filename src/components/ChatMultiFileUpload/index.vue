<script setup>
import {sendFileMsg} from "@/api/fansMsg.js";
import emitter from "@/hooks/useEventBus.js";
import {ElIcon, ElMessage} from 'element-plus'
import {Folder} from "@element-plus/icons-vue";
import {SEND_FAIL, SEND_NEW_MSG, SEND_SUCCESS} from "@/utils/EventConfig.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {createMessageContent} from "@/utils/createMessage.js";

const props = defineProps({
  tagType: String,
  disabled: Boolean
})

const tenantAccountStore = useTenantAccountStore();
const sessionStore = useSessionStore();

const uploadRef = ref()
const isUploadDisabled = computed(() => {
  return props.disabled ||
      sessionStore.isSend ||
      !sessionStore.detailInfo?.id ||
      sessionStore.detailInfo?.oauthStatus !== 1 ||
      sessionStore.detailInfo?.channelType === 'instagram'
})

const beforeUpload = (file) => {
  if (file.size > 25 * 1024 * 1024) {
    ElMessage.error(`文件 ${file.name} 大小超过限制 (最大25MB)`)
    return false
  }
  return true
}

const handleExceed = () => {
  ElMessage.warning(`最多只能上传1个文件`)
  uploadRef.value.clearFiles()
}

// 串行队列：初始为已完成的 Promise
let queue = Promise.resolve()
const customRequest = ({file, onSuccess, onError}) => {

  const otherContentArr = [{
    type: 'file',
    name: file.name,
    fileSize: file.size,
    path: URL.createObjectURL(file),
  }]

  const messageContent = createMessageContent({
    tenantAccountStore,
    sessionStore,
    content: null,
    msgType: "attachment",
    otherContent: otherContentArr
  })
  emitter.emit(SEND_NEW_MSG, messageContent)

  sessionStore.isSend = true
  queue = queue.then(() => {
    const formData = new FormData()
    formData.append('file', file)
    return sendFileMsg(
        {
          channelUserId: sessionStore.detailInfo?.channelUserId,
          channelId: sessionStore.detailInfo?.channelId,
          tagType: props.tagType
        }, formData)
        .then((res) => {
          if (res.status === 0) {
            emitter.emit(SEND_SUCCESS);
            onSuccess(res)
          } else {
            emitter.emit(SEND_FAIL);
          }
        })
        .catch((err) => {
          onError(err)
        })
  })
}

let timer = null
const handleChange = () => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    uploadRef.value.submit()
    queue.then(() => {
      uploadRef.value.clearFiles()
    })
  }, 100)
}
</script>

<template>
  <el-upload
      ref="uploadRef"
      class="multi-uploader"
      :disabled="isUploadDisabled"
      :show-file-list="false"
      :auto-upload="false"
      :http-request="customRequest"
      :before-upload="beforeUpload"
      :on-exceed="handleExceed"
      :on-change="handleChange"
      :limit="1"
      :multiple="false"
  >
    <el-icon :color="isUploadDisabled ? '#d1d5db' : 'currentColor'" :size="22">
      <Folder/>
    </el-icon>
  </el-upload>
</template>

<style scoped lang="scss">
.multi-uploader {
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
</style>
