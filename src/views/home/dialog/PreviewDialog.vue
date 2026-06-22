<script setup>
import {staticFileUrl} from "@/utils/config.js";
import {Picture as IconPicture} from "@element-plus/icons-vue";

const props = defineProps({
  previewVisible: Boolean,
  previewItem: Object
})

const emit = defineEmits(['update:previewVisible']);

// 关闭弹窗
const handleClose = () => {
  emit('update:previewVisible', false);
}
</script>

<template>
  <CustomDialog
      :model-value="previewVisible"
      :show-footer="false"
      :show-header="false"
      :draggable="true"
      :destroy-on-close="true"
      bg-color="transparent"
      width="40%"
      @close="handleClose"
  >
    <!--视频-->
    <div v-if="previewItem['type']==='video'" class="w-full flex items-center justify-center">
      <video :src="staticFileUrl+previewItem['path']" controls style="max-width: 100%; height: 400px; object-fit: fill;"/>
    </div>
  </CustomDialog>
</template>
