<script setup>
import {ElMessage} from 'element-plus'
import emitter from "@/hooks/useEventBus.js";
import {sendImageMsg} from '@/api/fansMsg.js'
import {Picture} from "@element-plus/icons-vue";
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
  return props.disabled || sessionStore.isSend || !sessionStore.detailInfo?.id || sessionStore.detailInfo?.oauthStatus !== 1
})

const validTypes = ['image/jpeg', 'image/png', 'image/jpg',]
const fileList = ref([])// 文件列表
const isSelectingFiles = ref(false);// 用于跟踪文件选择状态
const isUploading = ref(false);// 上传中状态
const handleExceed = () => {
  ElMessage.warning(`最多只能上传9张图片`)
  uploadRef.value.clearFiles()
}
const handleImageChange = (file, newFileList) => {
  if (file.name.length >= 60) {
    ElMessage.error(`文件 ${file.name} 名称过长 (最大60字符)`);
    uploadRef.value.clearFiles()
    return;
  }
  if (!validTypes.includes(file.raw.type)) {
    ElMessage.error(`文件 ${file.name} 格式不支持`);
    uploadRef.value.clearFiles()
    return;
  }
  if (file.raw.size > 8 * 1024 * 1024) {
    ElMessage.error(`文件 ${file.name} 大小超过限制 (最大8MB)`);
    uploadRef.value.clearFiles()
    return;
  }

  newFileList.forEach(f => {
    if (!f.src && f.raw) {
      f.src = URL.createObjectURL(f.raw);
    }
  });
  fileList.value = newFileList;

  if (file.status === 'ready' && !isSelectingFiles.value && !isUploading.value) {
    isSelectingFiles.value = true;

    // 等待所有文件添加完成后自动上传
    setTimeout(() => {
      isSelectingFiles.value = false;
      handleBatchUpload();
    }, 200);
  }
}

const handleBatchUpload = async () => {
  if (fileList.value.length === 0 || isUploading.value) {
    return;
  }

  const otherContentArr = fileList.value.map(img => ({
    type: 'image',
    path: img.src,
  }));
  const messageContent = createMessageContent({
    tenantAccountStore,
    sessionStore,
    content: null,
    msgType: "attachment",
    otherContent: otherContentArr
  })
  emitter.emit(SEND_NEW_MSG, messageContent)

  try {
    isUploading.value = true;
    sessionStore.isSend = true;

    const formData = new FormData();

    fileList.value.forEach((file) => {
      formData.append('files', file.raw);
    });

    const res = await sendImageMsg({
      channelUserId: sessionStore.detailInfo?.channelUserId,
      channelId: sessionStore.detailInfo?.channelId,
      tagType: props.tagType
    }, formData);

    if (res.status === 0) {
      fileList.value = [];
      emitter.emit(SEND_SUCCESS);
    } else {
      emitter.emit(SEND_FAIL);
    }
  } catch (error) {
    ElMessage.error('图片上传失败，请重试！', error);
  } finally {
    isUploading.value = false;
    uploadRef.value.clearFiles()
  }
}
</script>

<template>
  <el-upload
      ref="uploadRef"
      class="multi-uploader"
      :file-list="fileList"
      accept="image/jpeg,image/png,image/jpg"
      :disabled="isUploadDisabled"
      :multiple="sessionStore.detailInfo?.channelType !== 'instagram'"
      :limit="9"
      :show-file-list="false"
      :auto-upload="false"
      :on-change="handleImageChange"
      :on-exceed="handleExceed"
  >
    <el-icon :color="isUploadDisabled ? '#d1d5db' : 'currentColor'" :size="22">
      <Picture/>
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
