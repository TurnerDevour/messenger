<template>
  <div>
    <!-- 多张图片 -->
    <div v-if="item.otherContent.length > 1" class="border rounded">
      <div class="px-2 pt-2 text-sm text-[#999999]">共 {{ item.otherContent.length }} 张图片</div>
      <div :class="`p-2 grid ${item.otherContent.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-2`">
        <el-image v-for="(img, idx) in item.otherContent.slice(0, 3)" :key="idx"
                  style="width: 100px; height: 100px"
                  :src="getImgSrc(img)"
                  :preview-src-list="getPreviewList()"
                  show-progress
                  :initial-index="idx"
                  fit="cover"
                  hide-on-click-modal
        />
      </div>
    </div>
    <!-- 单张图片 -->
    <div v-else class="flex">
      <el-image v-for="(image, idx) in item.otherContent" :key="idx"
                :preview-src-list="[getImgSrc(image)]"
                :src="getImgSrc(image)"
                class="cursor-pointer"
                hide-on-click-modal
                fit="cover"
                style="width: 100px;max-height: 200px;"
                @load="handleImageLoad">
        <template #error>
          <div class="relative flex justify-center">
            <div class="relative flex h-[100px] w-[100px] items-center justify-center bg-gray-200">
              <el-icon size="30" class="text-gray-400">
                <Picture/>
              </el-icon>
              <div v-if="isMe && imageId === item.id" class="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
                <el-icon class="is-loading" color="#FFFFFF" size="30">
                  <RefreshRight/>
                </el-icon>
              </div>
            </div>
          </div>
        </template>
      </el-image>
    </div>
  </div>
</template>

<script setup>
import {Picture, RefreshRight} from "@element-plus/icons-vue";
import {staticFileUrl} from "@/utils/config.js";

const props = defineProps({
  item: {type: Object, required: true},
  isMe: {type: Boolean, default: false},
  handleImageLoad: {
    type: Function, default: () => {
    }
  },
  imageId: String
});

const getImgSrc = (img) => {
  const path = img?.path || '';
  if (path.startsWith('blob:') || path.startsWith('data:')) {
    return path;
  }
  return staticFileUrl + path;
}

const getPreviewList = () => {
  return props.item.otherContent.map(i => getImgSrc(i));
}
</script>


