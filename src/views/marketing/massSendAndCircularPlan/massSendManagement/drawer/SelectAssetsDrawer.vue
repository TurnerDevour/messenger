<script setup>
import {preview} from 'v-preview-image'
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {tenantMaterialGetList} from "@/api/tenantMaterial.js";
import {staticFileUrl} from "@/utils/config.js";
import foldImage from "@/assets/images/fold.png";
import audio from "@/assets/images/audio.png";
import {getFileIcon} from "@/utils/tools.js";
import {Clock, Folder, Picture as IconPicture} from '@element-plus/icons-vue'
import PreviewDialog from "@/views/home/dialog/PreviewDialog.vue";
import SvgIcon from "@/components/SvgIcon/index.vue";

const segmentedValue = ref('image')
const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const scrollWrapperRef = ref()
const {availableHeight: assetsScrollHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [segmentedValue], {
  containerRef: scrollWrapperRef,
  observeRefs: [pageControlsRef],
  minHeight: 180,
})
let drawerHeightRefreshTimer = null

const refreshDrawerScrollHeight = async () => {
  await nextTick()
  await refreshAvailableHeight()

  clearTimeout(drawerHeightRefreshTimer)
  drawerHeightRefreshTimer = setTimeout(() => {
    refreshAvailableHeight()
  }, 320)
}

const props = defineProps({
  assetsDrawerVisible: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['update:assetsDrawerVisible', 'selectAssets'])

const owner = ref(null) // 1 个人素材库  null 公共素材库
const parentId = ref(null)  //parentId上级目录，顶级目录传null，进入某个目录之后，需要传入该目录id;
const assetsNameValue = ref(null) // 公共素材库搜索
const orderType = ref(1) //排序类型 orderType 1按创建时间倒排，2文件夹排在前面。
const segmentedOptions = [
  {
    label: '图片',
    value: 'image',
  },
  {
    label: '文件',
    value: 'file',
  },
  {
    label: '语音',
    value: 'audio',
  },
  {
    label: '视频',
    value: 'video',
  },
]
const assetsList = ref([]) // 素材库列表
const previewVisible = ref(false) // 预览组件弹窗
let previewItem = ref(null) // 预览item

const handleSegmented = async (val) => {
  assetsList.value = []
  segmentedValue.value = val
  foldList.value = [{
    id: null,
    name: '全部文件'
  }]
  parentId.value = null
  await getAssetsList()
}

//获取素材库列表
const loading = ref(false)
const getAssetsList = async () => {
  loading.value = true
  try {
    const res = await tenantMaterialGetList({
      type: segmentedValue.value,
      name: assetsNameValue.value,
      orderType: orderType.value,
      owner: owner.value,
      parentId: parentId.value
    })
    if (res.status === 0) {
      if (segmentedValue.value === 'audio') {
        assetsList.value = res.data.map(item => {
          return {
            ...item,
            playing: false
          }
        })
      } else {
        assetsList.value = res.data
      }
      await refreshDrawerScrollHeight()
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

//排序
const handleOrderSort = (type) => {
  orderType.value = type
  getAssetsList()
}

//打开文件夹
let foldList = ref([
  {
    id: null,
    name: '全部文件'
  }
])
const handleFoldClick = (item) => {
  parentId.value = item.id
  foldList.value.push({
    id: item.id,
    name: item.name
  })
  getAssetsList()
}
//点击文件夹导航
const handleBreadcrumbClick = (item) => {
  parentId.value = item.id
  let index = foldList.value.findIndex(i => i.id === item.id)
  foldList.value.splice(index + 1, foldList.value.length - index - 1)
  getAssetsList()
}
// 选择素材
const assetsSelectedIds = ref([])
const assetsCheckedList = ref([])
const handleSelected = (item) => {
  const idx = assetsSelectedIds.value.indexOf(item.id)
  if (idx > -1) {
    assetsSelectedIds.value.splice(idx, 1)
    assetsCheckedList.value = assetsCheckedList.value.filter(i => i.id !== item.id)
  } else {
    assetsSelectedIds.value.push(item.id)
    assetsCheckedList.value.push(item)
  }
}
// 下载
const handleDownload = (item) => {
  // 通过a标签实现下载，隐藏a标签，下载完后然后移除a标签
  const a = document.createElement('a');
  a.href = staticFileUrl + item.filePath;
  a.download = item.name;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
// 播放
const audioRef = ref()
const handleAudioPlayer = (item) => {
  let audioSrc = encodeURI(staticFileUrl + item.filePath)
  let audioEl = audioRef.value.find(audio => audio.src === audioSrc)

  if (!audioEl) return;

  let isPlaying = audioEl.paused;
  assetsList.value.forEach(audio => {
    if (audio.id === item.id) {
      audio.playing = isPlaying;
      if (isPlaying) {
        audioEl.play();
      } else {
        audioEl.pause();
      }
    } else {
      audio.playing = false;
    }
  });

  audioRef.value.filter(audio => audio !== audioEl).forEach(audio => {
    audio.pause();
    audio.currentTime = 0;
  });

  audioEl.onended = () => {
    let audioItem = assetsList.value.find(item => staticFileUrl + item.filePath.replace(/\\/g, '/') === audioEl.src);
    if (audioItem) {
      audioItem.playing = false;
    }
  }
}
//视频播放
const videoRef = ref(null)
const handleVideoPlayer = (item) => {
  previewItem.value = {
    type: 'video',
    path: item.filePath
  }
  previewVisible.value = true
}

watch(() => props.assetsDrawerVisible, (newValue) => {
  if (newValue) {
    refreshDrawerScrollHeight()
    getAssetsList()
  } else {
    clearTimeout(drawerHeightRefreshTimer)
    foldList.value = [{
      id: null,
      name: '全部文件'
    }]
    parentId.value = null
    orderType.value = 1
    segmentedValue.value = 'image'
  }
}, {immediate: true})

const handleClose = () => {
  assetsCheckedList.value = []
  assetsSelectedIds.value = []
  emit('update:assetsDrawerVisible', false)
}

const handleConfirm = () => {
  emit('selectAssets', assetsCheckedList.value)
  handleClose()
}

onBeforeUnmount(() => {
  clearTimeout(drawerHeightRefreshTimer)
})
</script>

<template>
  <div>
    <CustomDrawer
        :model-value="assetsDrawerVisible"
        :with-header="true"
        :show-close-icon="false"
        :show-footer="true"
        title="选择素材"
        size="30%"
        @close="handleClose"
        @confirm="handleConfirm"
        :destroy-on-close="true"
    >
      <div class="flex h-full min-h-0 flex-col p-2">
        <div ref="pageControlsRef">
          <el-segmented v-model="segmentedValue" :options="segmentedOptions" block @change="handleSegmented"/>

          <!--快捷操作栏-->
          <div class="flex justify-between pt-4">
            <div class="flex items-center">
            </div>

            <div class="flex items-center">
              <span>排序：</span>
              <el-icon
                  :color="orderType === 1 ? '#5861FE': ''"
                  :size="22"
                  class="cursor-pointer"
                  @click="handleOrderSort(1)">
                <Clock/>
              </el-icon>
              <el-icon
                  v-if="segmentedValue !== 'mp' && segmentedValue !== 'link'"
                  :color="orderType === 2 ? '#5861FE': ''"
                  :size="22"
                  class="ml-4 cursor-pointer"
                  @click="handleOrderSort(2)">
                <Folder/>
              </el-icon>
            </div>
          </div>

          <!--面包屑导航-->
          <div class="py-2 flex">
            <template v-if="foldList && foldList.length > 0">
              <div v-for="(item,index) in foldList" class="flex items-center">
                <div v-if="index !== foldList.length - 1" class="text-[#999]" @click="handleBreadcrumbClick(item)">
                  <span class="cursor-pointer text-xs">{{ item.name }}</span>
                  <span class="text-[#999] mx-1 text-xs">&gt;</span>
                </div>
                <div v-else>
                  <span class="text-xs mr-1">{{ item.name }}</span>
                </div>
              </div>
            </template>
          </div>
        </div>

        <!--素材内容区域-->
        <div ref="scrollWrapperRef" class="flex-1 min-h-0">
          <el-scrollbar v-loading="loading" :height="assetsScrollHeight">
            <div :class="assetsList && assetsList.length>0 ? 'grid grid-cols-[repeat(auto-fill,_minmax(100px,_1fr))] gap-2 mb-2' : ''">
              <!--图片-->
              <template v-if="segmentedValue==='image'">
                <template v-if="assetsList && assetsList.length > 0">
                  <div v-for="item in assetsList" :key="item.id" class="border relative bg-white p-2 rounded-lg hover:shadow-md duration-200 cursor-pointer">
                    <template v-if="!item.isGroup">
                      <div class="relative group flex justify-center items-center">
                        <el-image
                            :src="staticFileUrl+item.filePath"
                            hide-on-click-modal
                            style="height: 80px;width: 100%;"
                            @click="handleSelected(item)"
                        >
                          <template #error>
                            <div class="w-full h-full flex items-center justify-center">
                              <el-icon :size="50">
                                <icon-picture/>
                              </el-icon>
                            </div>
                          </template>
                        </el-image>

                        <div v-if="assetsSelectedIds.includes(item.id)" class="absolute right-0 top-0">
                          <svg-icon icon-class="checked" size="28"/>
                        </div>

                        <div class="absolute bottom-0 left-0 hidden group-hover:block bg-black bg-opacity-40 w-full h-6 text-white text-xs">
                          <div class="flex items-center justify-center px-1 h-full">
                            <div class="" @click="preview(staticFileUrl+item.filePath)">查看</div>
                          </div>
                        </div>
                      </div>
                      <div class="text-center mt-2">
                        <div class="w-full truncate text-xs">{{ item.name }}</div>
                      </div>
                    </template>
                    <!--文件夹-->
                    <div v-else class="bg-white duration-200 cursor-pointer">
                      <div class="w-full flex justify-center">
                        <el-image :src="foldImage" style="width: auto; height: 80px;" @click="handleFoldClick(item)">
                          <template #error>
                            <div class="w-full h-full flex items-center justify-center">
                              <el-icon :size="50">
                                <icon-picture/>
                              </el-icon>
                            </div>
                          </template>
                        </el-image>
                      </div>
                      <div class="text-center mt-2">
                        <div class="w-full truncate text-xs">{{ item.name }}</div>
                      </div>
                    </div>
                  </div>
                </template>
                <div v-else>
                  <el-empty description="暂无数据"/>
                </div>
              </template>

              <!--文件-->
              <template v-if="segmentedValue==='file'">
                <template v-if="assetsList && assetsList.length > 0">
                  <div v-for="item in assetsList" :key="item.id" class="border relative bg-white p-2 rounded-lg hover:shadow-md duration-200 cursor-pointer">
                    <template v-if="!item.isGroup">
                      <div class="group relative flex justify-center items-center">
                        <el-image
                            :src="getFileIcon(item.filePath)"
                            style="width: auto;height: 80px;"
                            @click="handleSelected(item)"
                        >
                          <template #error>
                            <div class="w-full h-full flex items-center justify-center">
                              <el-icon :size="50">
                                <icon-picture/>
                              </el-icon>
                            </div>
                          </template>
                        </el-image>

                        <div v-if="assetsSelectedIds.includes(item.id)" class="absolute right-0 top-0">
                          <svg-icon icon-class="checked" size="28"/>
                        </div>

                        <div class="absolute bottom-0 left-0 hidden group-hover:block bg-black bg-opacity-40 w-full h-6 text-white text-xs">
                          <div class="flex items-center justify-center px-1 h-full">
                            <div class="" @click="handleDownload(item)">下载</div>
                          </div>
                        </div>
                      </div>
                      <div class="text-center mt-4">
                        <div class="w-full text-xs truncate">{{ item.name }}</div>
                      </div>
                    </template>

                    <!--文件夹-->
                    <div v-else class="bg-white duration-200 cursor-pointer">
                      <el-image :src="foldImage" style="width: auto; height: 80px;" @click="handleFoldClick(item)">
                        <template #error>
                          <div class="w-full h-full flex items-center justify-center">
                            <el-icon :size="50">
                              <icon-picture/>
                            </el-icon>
                          </div>
                        </template>
                      </el-image>
                      <div class="text-center mt-2">
                        <div class="w-full text-xs truncate">{{ item.name }}</div>
                      </div>
                    </div>
                  </div>
                </template>
                <div v-else>
                  <el-empty description="暂无数据"/>
                </div>
              </template>

              <!--语音-->
              <template v-if="segmentedValue==='audio'">
                <template v-if="assetsList && assetsList.length > 0">
                  <div v-for="item in assetsList" :key="item.id" class="border relative bg-white p-2 rounded-lg hover:shadow-md duration-200 cursor-pointer">
                    <template v-if="!item.isGroup">
                      <div class="group relative flex justify-center items-center">
                        <audio ref="audioRef" :src="staticFileUrl+item.filePath" controls hidden/>
                        <el-image
                            :src="audio"
                            style="width: auto; height: 80px;"
                            @click="handleSelected(item)"
                        >
                          <template #error>
                            <div class="w-full h-full flex items-center justify-center">
                              <el-icon :size="50">
                                <icon-picture/>
                              </el-icon>
                            </div>
                          </template>
                        </el-image>

                        <div v-if="assetsSelectedIds.includes(item.id)" class="absolute right-0 top-0">
                          <svg-icon icon-class="checked" size="28"/>
                        </div>

                        <div class="absolute bottom-0 left-0 hidden group-hover:block bg-black bg-opacity-40 w-full h-6 text-white text-xs">
                          <div class="flex items-center justify-center px-1 h-full">
                            <div class="" @click="handleAudioPlayer(item)">
                              <span v-if="item.playing">暂停</span>
                              <span v-else>播放</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div class="text-center mt-4">
                        <div class="w-full text-xs truncate">{{ item.name }}</div>
                      </div>
                    </template>

                    <!--文件夹-->
                    <div v-else class="bg-white duration-200 cursor-pointer">
                      <el-image :src="foldImage" style="width: auto; height: 80px;" @click="handleFoldClick(item)">
                        <template #error>
                          <div class="w-full h-full flex items-center justify-center">
                            <el-icon :size="50">
                              <icon-picture/>
                            </el-icon>
                          </div>
                        </template>
                      </el-image>
                      <div class="text-center mt-2">
                        <div class="w-full text-xs truncate">{{ item.name }}</div>
                      </div>
                    </div>
                  </div>
                </template>
                <div v-else>
                  <el-empty description="暂无数据"/>
                </div>
              </template>

              <!--视频-->
              <template v-if="segmentedValue==='video'">
                <template v-if="assetsList && assetsList.length > 0">
                  <div v-for="item in assetsList" :key="item.id" class="border relative bg-white p-2 rounded-lg hover:shadow-md duration-200 cursor-pointer">
                    <template v-if="!item.isGroup">
                      <div class="group relative flex justify-center items-center h-20">
                        <video
                            ref="videoRef"
                            :controls="false"
                            disablepictureinpicture
                            :src="staticFileUrl+item.filePath"
                            style="width: 100%; height: 100%; object-fit: fill"
                            @contextmenu.prevent
                            @click="handleSelected(item)"
                        />

                        <div v-if="assetsSelectedIds.includes(item.id)" class="absolute right-0 top-0">
                          <svg-icon icon-class="checked" size="28"/>
                        </div>

                        <div class="absolute bottom-0 left-0 hidden group-hover:block bg-black bg-opacity-40 w-full h-6 text-white text-xs">
                          <div class="flex items-center justify-center px-1 h-full">
                            <div class="" @click="handleVideoPlayer(item)">播放</div>
                          </div>
                        </div>
                      </div>
                      <div class="text-center mt-4">
                        <div class="w-full text-xs truncate">{{ item.name }}</div>
                      </div>
                    </template>

                    <!--文件夹-->
                    <div v-else class="bg-white duration-200 cursor-pointer">
                      <el-image :src="foldImage" style="width: auto; height: 80px;" @click="handleFoldClick(item)">
                        <template #error>
                          <div class="w-full h-full flex items-center justify-center">
                            <el-icon :size="50">
                              <icon-picture/>
                            </el-icon>
                          </div>
                        </template>
                      </el-image>
                      <div class="text-center mt-2">
                        <div class="w-full text-xs truncate">{{ item.name }}</div>
                      </div>
                    </div>
                  </div>
                </template>
                <div v-else>
                  <el-empty description="暂无数据"/>
                </div>
              </template>
            </div>
          </el-scrollbar>
        </div>
      </div>
    </CustomDrawer>

    <!--预览-->
    <PreviewDialog
        :preview-item="previewItem"
        :preview-visible="previewVisible"
        @update:previewVisible="previewVisible=$event"
    />
  </div>
</template>

<style scoped lang="scss">
:deep(.el-collapse-item__content) {
  padding-bottom: 0;
}
</style>
