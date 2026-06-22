<template>
  <div v-if="item.otherContent[0]?.path"
       class="flex items-center justify-end p-2 border cursor-pointer rounded-lg"
       @click="handleClick">
    <el-image :src="getFileIcon(item.otherContent[0]?.name)" class="" style="width: 44px;"/>
    <div class="ml-1">
      <div class="w-40 mb-1 break-all line-clamp-2 text-xs text-gray-500">
        {{ item.otherContent[0]?.name }}
      </div>
      <div class="text-xs text-gray-500">
        {{ formatFileSize(item.otherContent[0]?.fileSize) }}
      </div>
    </div>
  </div>

  <div v-else class="relative w-[150px] flex justify-center cursor-pointer bg-gray-200 h-[100px] items-center">
    <el-icon size="80" class="text-gray-400">
      <Document/>
    </el-icon>
    <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
      <el-icon :class="{ 'is-loading': fileId === item.id }" color="#FFFFFF" size="44">
        <RefreshRight/>
      </el-icon>
    </div>
  </div>
</template>

<script setup>
import {Document, RefreshRight} from "@element-plus/icons-vue";
import {formatFileSize, getFileIcon} from "@/utils/tools.js";

const props = defineProps({
  item: {type: Object, required: true},
  fileId: String
});

const emit = defineEmits(['download']);

const handleClick = () => {
  emit('download', props.item);
}
</script>

