<script setup>
import {ElMessage} from 'element-plus'
import {sendVideoMsg} from '@/api/fansMsg.js'
import {VideoPlay} from "@element-plus/icons-vue";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import emitter from "@/hooks/useEventBus.js";
import {SEND_FAIL, SEND_NEW_MSG, SEND_SUCCESS} from "@/utils/EventConfig.js";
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
  return props.disabled || sessionStore.isSend || !sessionStore.detailInfo?.id || sessionStore.detailInfo?.oauthStatus !== 1
})
const validTypes = ['video/mp4']
const beforeUpload = (file) => {
  if (!validTypes.includes(file.type)) {
    ElMessage.error(`文件 ${file.name} 格式不支持，仅支持 MP4 格式`)
    return false
  }

  if (file.size > 25 * 1024 * 1024) {
    ElMessage.error(`文件 ${file.name} 大小超过限制 (最大25MB)`)
    return false
  }
  return true
}

const handleExceed = () => {
  ElMessage.warning(`最多只能上传1个视频文件`)
  uploadRef.value.clearFiles()
}

// 串行队列：初始为已完成的 Promise
let queue = Promise.resolve()
const customRequest = ({file, onSuccess, onError}) => {

  const otherContentArr = [{
    type: 'video',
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


  sessionStore.isSend = true;
  queue = queue.then(() => {
    const formData = new FormData()
    formData.append('file', file)
    return sendVideoMsg(
        {
          channelUserId: sessionStore.detailInfo?.channelUserId,
          channelId: sessionStore.detailInfo?.channelId,
          tagType: props.tagType
        },
        formData
    ).then((res) => {
      if (res.status === 0) {
        emitter.emit(SEND_SUCCESS);
        onSuccess(res)
      } else {
        emitter.emit(SEND_FAIL);
      }
    }).catch((err) => {
      ElMessage.error(`上传 ${file.name} 失败`)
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
      :limit="1"
      :auto-upload="false"
      :show-file-list="false"
      :disabled="isUploadDisabled"
      :http-request="customRequest"
      :on-change="handleChange"
      :before-upload="beforeUpload"
      :on-exceed="handleExceed"
      :multiple="false"
      accept="video/mp4"
  >
    <el-icon :color="isUploadDisabled ? '#d1d5db' : 'currentColor'" :size="22">
      <VideoPlay/>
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
