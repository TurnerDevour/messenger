<template>
  <div v-if="item.otherContent[0]?.path" :class="['relative', item.loading ? 'cursor-not-allowed' : 'cursor-pointer']" @click="handlePreview(item)">
    <video :src="getVideoSrc(item)" class="rounded-lg" disablepictureinpicture
           style="width: 150px; height: auto; object-fit: fill" @contextmenu.prevent/>

    <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
      <div v-if="isMe && item.loading && !item.sendError">
        <el-icon class="is-loading" :size="40" color="#fff">
          <Loading/>
        </el-icon>
      </div>
      <div v-else>
        <svg-icon color="#fff" icon-class="playCircle" size="44"/>
      </div>
    </div>
  </div>

  <div v-else class="">
    <!-- 存在缩略图 -->
    <div v-if="item.otherContent?.videoThumbUrl" class="relative w-[150px] h-auto cursor-pointer">
      <img :src="getThumbSrc(item)" alt=""/>
      <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <el-icon :class="{ 'is-loading': videoId === item.id }" color="#FFFFFF" size="44">
          <RefreshRight/>
        </el-icon>
      </div>
    </div>

    <!-- 没有缩略图 -->
    <div v-else class="relative w-[150px] flex justify-center cursor-pointer bg-gray-200 h-[100px] items-center">
      <el-icon size="50" class="text-gray-400">
        <VideoCamera/>
      </el-icon>
      <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
        <el-icon :class="{ 'is-loading': videoId === item.id }" color="#FFFFFF" size="44">
          <RefreshRight/>
        </el-icon>
      </div>
    </div>
  </div>
</template>

<script setup>
import {VideoCamera, RefreshRight, Loading} from "@element-plus/icons-vue";
import {staticFileUrl} from "@/utils/config.js";

const props = defineProps({
  item: {type: Object, required: true},
  isMe: {type: Boolean, default: false},
  videoId: String
});

const emit = defineEmits(['preview']);

const handlePreview = (item) => {
  if (item.loading) return;
  emit('preview', item);
}

const getVideoSrc = (item) => {
  const path = item.otherContent?.[0]?.path;
  if (!path) return '';
  if (path.startsWith('blob:') || path.startsWith('http') || path.startsWith('data:')) {
    return path;
  }
  return staticFileUrl + path;
}

const getThumbSrc = (item) => {
  return staticFileUrl + item.otherContent.videoThumbUrl;
}
</script>
