<script setup>
import {staticFileUrl} from "@/utils/config.js";
import {Picture as IconPicture} from "@element-plus/icons-vue";

const props = defineProps({
  previewVisible: Boolean,
  previewItem: Object
})

const emit = defineEmits(['update:previewVisible']);

const srcList = ref([]);
watch(() => props.previewVisible, (newVal) => {
  if (newVal) {
    srcList.value = [staticFileUrl + props.previewItem.filePath];
  }
})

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
      :destroy-on-close="true"
      bg-color="transparent"
      width="40%"
      @close="handleClose"
  >
    <!--图片-->
    <div v-if="previewItem['type']==='picture'" class="w-full flex items-center justify-center">
      <el-image
          :src="staticFileUrl+previewItem['filePath']">
        <template #error>
          <div class="w-full h-full flex items-center justify-center">
            <el-icon :size="50">
              <icon-picture/>
            </el-icon>
          </div>
        </template>
      </el-image>
    </div>
    <!--视频-->
    <div v-if="previewItem['type']==='video'" class="w-full flex items-center justify-center">
      <video :src="staticFileUrl+previewItem['filePath']" controls style="max-width: 100%; height: 400px; object-fit: fill;"/>
    </div>
  </CustomDialog>
</template>

<style lang="scss" scoped>

</style>
