<script setup>
import {ref} from 'vue';
import {ElMessage} from 'element-plus';
import {uploadFileApi} from '@/api/fileUpload.js';
import {Plus} from "@element-plus/icons-vue";
import {staticFileUrl} from "@/utils/config.js";

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  }
})
const emits = defineEmits(['update:modelValue'])


const imageUrl = ref(props.modelValue);
watch(() => props.modelValue, (v) => {
  imageUrl.value = v
})

/* 前置校验：仅允许JPG、PNG且小于8MB */
const beforeUpload = (file) => {
  const isJPGorPNG = file.type === 'image/jpeg' || file.type === 'image/png';
  const isLt8M = file.size / 1024 / 1024 < 8;
  if (!isJPGorPNG) {
    ElMessage.error('上传图片只能是 JPG/PNG 格式!');
  }
  if (!isLt8M) {
    ElMessage.error('上传图片大小不能超过 8MB!');
  }
  return isJPGorPNG && isLt8M;
};

/* 自定义上传函数 */
const handleUpload = async (option) => {
  const formData = new FormData();
  formData.append('file', option.file);
  try {
    const res = await uploadFileApi(formData);
    if (res.status === 0) {
      imageUrl.value = res.data;
      emits('update:modelValue', imageUrl.value)
      option.onSuccess(res, option.file);
    } else {
      option.onError(new Error('上传失败'));
    }
  } catch (error) {
    option.onError(error);
  }
};
</script>

<template>
  <el-upload
      class="avatar-uploader"
      :http-request="handleUpload"
      :show-file-list="false"
      :before-upload="beforeUpload"
  >
    <img v-if="imageUrl" :src="staticFileUrl+imageUrl" class="avatar" alt=""/>
    <el-icon v-else class="avatar-uploader-icon">
      <Plus/>
    </el-icon>
  </el-upload>
</template>

<style scoped lang="scss">
.avatar-uploader {
  display: flex;
  cursor: pointer;
  border: 1px dashed #DCDFE6FF;
  border-radius: 6px;
}

.avatar {
  width: 100px;
  height: 100%;
  object-fit: cover;
  border-radius: 6px;
}

.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 100px;
  height: 100px;
  line-height: 100px;
  text-align: center;
}
</style>
