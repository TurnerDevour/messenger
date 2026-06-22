<script setup>
import foldImage from '@/assets/images/fold.png'
import audio from "@/assets/images/audio.png";
import PreviewDialog from "@/views/home/dialog/PreviewDialog.vue";
import AddOrUpdateDirAndFileDialog from "@/views/home/dialog/AddOrUpdateDirAndFileDialog.vue";
import {CirclePlus, Clock, Folder, FolderAdd, Loading, MoreFilled, Picture as IconPicture, Search} from '@element-plus/icons-vue'
import {sendMsgByMaterialId} from "@/api/fansMsg.js";
import {tenantMaterialDeleteApi, tenantMaterialDeleteDirApi, tenantMaterialGetList, tenantMaterialUploadFileApi} from "@/api/tenantMaterial.js";
import {staticFileUrl} from "@/utils/config.js";
import {ElMessage} from "element-plus";
import {useMassStore} from "@/store/modules/useMassStore.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import emitter from "@/hooks/useEventBus.js";
import {SELECTED_MATERIAL, SEND_FAIL, SEND_NEW_MSG, SEND_SUCCESS} from "@/utils/EventConfig.js";
import {getFileIcon} from "@/utils/tools.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import dayjs from "dayjs";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {createMessageContent} from "@/utils/createMessage.js";

const segmentedValue = ref('image')
const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const scrollWrapperRef = ref()
const {availableHeight: assetsScrollHeight} = useAvailableHeight(tableHeight, [segmentedValue], {
  containerRef: scrollWrapperRef,
  observeRefs: [pageControlsRef],
  minHeight: 180,
})
const massStore = useMassStore()
const sessionStore = useSessionStore()
const tenantAccountStore = useTenantAccountStore()

const props = defineProps({
  tabActive: String,
  drawer: Boolean
})

const emit = defineEmits(['onEmitSegmentedValue', 'onEmitTabActive', 'onEmitClose'])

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
const previewDialog = ref(false) // 预览组件弹窗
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
  emit('onEmitSegmentedValue', val)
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
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

// 新增目录
const id = ref(null)
const dirFileName = ref(null)
const dirAndFileDialogVisible = ref(false)
const handleFoldAdd = () => {
  id.value = null
  dirFileName.value = null
  dirAndFileDialogVisible.value = true
}

/*****上传文件******/
const uploadRef = ref()
const uploadQueue = ref([])
const isUploading = ref(false)
const validImageTypes = ['image/jpeg', 'image/png', 'image/jpg']
const validAudioTypes = ['audio/mp3', 'audio/mpeg']
const validVideoTypes = ['video/mp4']
const beforeUpload = (file) => {
  if (segmentedValue.value === 'image') {
    if (!validImageTypes.includes(file.type)) {
      ElMessage.error(`文件 ${file.name} 格式不支持，仅支持 JPG、PNG 格式`)
      return false
    }

    if (file.size / 1024 / 1024 > 8) {
      ElMessage.error(`文件 ${file.name} 大小超过8MB`)
      return false
    }
    return true

  } else if (segmentedValue.value === 'audio') {
    if (!validAudioTypes.includes(file.type)) {
      ElMessage.error(`文件 ${file.name} 格式不支持，仅支持 MP3 格式`)
      return false
    }

    if (file.size / 1024 / 1024 > 25) {
      ElMessage.error(`音频 ${file.name} 大小超过25MB`)
      return false
    }

    return true

  } else if (segmentedValue.value === 'video') {
    if (!validVideoTypes.includes(file.type)) {
      ElMessage.error(`文件 ${file.name} 格式不支持，仅支持 MP4 格式`)
      return false
    }

    if (file.size / 1024 / 1024 > 25) {
      ElMessage.error(`文件 ${file.name} 大小超过25MB`)
      return false
    }

    return true

  } else if (segmentedValue.value === 'file') {
    if (file.size / 1024 / 1024 > 25) {
      ElMessage.error(`文件 ${file.name} 大小超过25MB`)
      return false
    }

    return true
  }
}
const handleExceed = () => {
  const typeMap = {
    image: '最多只能上传9张图片',
    audio: '最多只能上传9个音频文件',
    video: '最多只能上传9个视频文件',
    file: '最多只能上传9个文件'
  }
  ElMessage.warning(typeMap[segmentedValue.value] || '超出上传数量限制')
  uploadRef.value.clearFiles()
}
const processQueue = async () => {
  if (isUploading.value || uploadQueue.value.length === 0) return
  isUploading.value = true
  const option = uploadQueue.value.shift()
  const params = {
    type: segmentedValue.value,
    parentId: parentId.value,
    owner: owner.value
  }
  const formData = new FormData()
  formData.append('file', option.file)
  try {
    const res = await tenantMaterialUploadFileApi(params, formData)
    if (res.status === 0) {
      option.onSuccess(res, option.file)
      await getAssetsList()
    } else {
      option.onError(new Error('上传失败'))
    }
  } catch (error) {
    option.onError(error)
  } finally {
    isUploading.value = false
    //uploadRef.value.clearFiles()
    processQueue()
  }
}
const handleUpload = (option) => {
  uploadQueue.value.push(option)
  processQueue()
}

//排序
const handleOrderSort = (type) => {
  orderType.value = type
  getAssetsList()
}

// 目录重命名 / 删除目录
const handleDirCommand = async (command) => {
  if (command.name === 'renameDir') {
    id.value = command.id
    dirFileName.value = assetsList.value.find(item => item.id === command.id).name
    dirAndFileDialogVisible.value = true
  } else {
    try {
      //删除目录
      const res = await tenantMaterialDeleteDirApi({id: command.id})
      if (res.status === 0) {
        await getAssetsList()
        ElMessage.success('删除成功')
      }
    } catch (e) {
      console.log(e)
    }
  }
}

// 文件重命名 / 删除文件
const handleFileCommand = async (command) => {
  if (command.name === 'renameFile') {
    id.value = command.id
    dirFileName.value = assetsList.value.find(item => item.id === command.id).name
    dirAndFileDialogVisible.value = true
  } else {
    try {
      //删除目录
      const res = await tenantMaterialDeleteApi({id: command.id})
      if (res.status === 0) {
        ElMessage.success('删除成功')
        await getAssetsList()
      }
    } catch (e) {
      console.log(e)
    }
  }
}

//选择
const handleSelected = (item) => {
  emitter.emit(SELECTED_MATERIAL, item)
}

// 发送
const handleSend = async (item) => {
  // 检查会话信息是否有效
  if (!(sessionStore.detailInfo?.id && sessionStore.detailInfo?.oauthStatus === 1)) {
    ElMessage.error('当前会话不允许发送信息，请检查会话状态')
    return;
  }

  if (sessionStore.detailInfo?.channelType === "instagram" && segmentedValue.value === 'file') {
    ElMessage.error('Instagram 账号不支持发送文件消息')
    return;
  }

  const otherContentArr = [{
    type: item.type,
    name: item.name,
    fileSize: item.contentSize,
    path: item.filePath,
  }];
  const messageContent = createMessageContent({
    tenantAccountStore,
    sessionStore,
    content: null,
    msgType: "attachment",
    otherContent: otherContentArr
  })
  emitter.emit(SEND_NEW_MSG, messageContent)

  try {
    sessionStore.isSend = true
    emit('onEmitClose')
    let res = await sendMsgByMaterialId({
      materialId: item.id,
      channelUserId: sessionStore.detailInfo?.channelUserId,
      channelId: sessionStore.detailInfo?.channelId,
    })

    if (res.status === 0) {
      ElMessage.success('发送成功')
      emitter.emit(SEND_SUCCESS);
    } else {
      emitter.emit(SEND_FAIL);
    }
  } catch (e) {
    console.log(e)
  }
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

  if (!audioEl) return; // 如果没有找到对应的音频元素，直接返回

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

  // 找到所有不等于 audioEl 的音频元素，然后暂停并重置它们
  audioRef.value.filter(audio => audio !== audioEl).forEach(audio => {
    audio.pause();
    audio.currentTime = 0;
  });

  // 监听播放结束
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
  console.log('item', item)
  previewItem.value = {
    type: 'video',
    path: item.filePath
  }
  previewDialog.value = true
}

watch(() => props.drawer, (value) => {
  if (value) {
    owner.value = props.tabActive === 'publicAssets' ? null : 1
    getAssetsList()
  } else {
    foldList.value = [{
      id: null,
      name: '全部文件'
    }]
    parentId.value = null
    segmentedValue.value = 'image'
    getAssetsList()
    emit('onEmitTabActive')
  }
}, {immediate: true})

watch(() => props.tabActive, (value) => {
  if (value === 'publicAssets') {
    owner.value = null
  } else {
    owner.value = 1
  }
}, {immediate: true})

defineExpose({
  getAssetsList
})
</script>

<template>
  <div ref="pageControlsRef">
    <el-segmented v-model="segmentedValue" :options="segmentedOptions" block @change="handleSegmented"/>

    <el-input
        v-model="assetsNameValue"
        class="pt-2"
        clearable
        placeholder="输入素材标题/文件夹名称"
        @input="getAssetsList"
    >
      <template #append>
        <el-button :icon="Search" type="primary" @click="getAssetsList"></el-button>
      </template>
    </el-input>

    <!--快捷操作栏-->
    <div class="flex justify-between pt-4">
      <div class="flex items-center">
        <template v-if="owner">
          <span>快捷操作：</span>
          <!--上传文件-->
          <el-upload
              v-if="!isUploading"
              v-show="segmentedValue!=='audio'"
              ref="uploadRef"
              :http-request="handleUpload"
              :before-upload="beforeUpload"
              :on-exceed="handleExceed"
              :show-file-list="false"
              :limit="9"
              multiple
              class="h-full flex items-center"
          >
            <el-icon :size="22" class="mr-4 cursor-pointer">
              <CirclePlus/>
            </el-icon>
          </el-upload>
          <el-icon v-else class="is-loading mr-4">
            <Loading/>
          </el-icon>

          <!--新建目录-->
          <el-icon :size="22" class="cursor-pointer" @click="handleFoldAdd">
            <FolderAdd/>
          </el-icon>
        </template>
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
  <div ref="scrollWrapperRef">
    <el-scrollbar v-loading="loading" :height="assetsScrollHeight">
    <div :class="assetsList && assetsList.length>0 ? 'grid grid-cols-[repeat(auto-fill,_minmax(120px,_1fr))] gap-2 mb-2' : ''">
      <!--图片-->
      <template v-if="segmentedValue==='image'">
        <template v-if="assetsList && assetsList.length > 0">
          <div v-for="item in assetsList" :key="item.id" class="border relative bg-white p-2 rounded-lg hover:shadow-md duration-200 cursor-pointer">
            <template v-if="!item.isGroup">
              <div v-if="owner" class="w-full h-4 flex items-center justify-end">
                <el-dropdown :disabled="!owner" trigger="click" @command="handleFileCommand">
                    <span class="el-dropdown-link">
                      <el-icon :size="16" class=" cursor-pointer">
                        <MoreFilled/>
                      </el-icon>
                    </span>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{name: 'renameFile',id: item.id}">重命名</el-dropdown-item>
                      <el-dropdown-item :command="{name: 'delFile',id: item.id}">删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
              <div class="group relative flex justify-center items-center">
                <el-image
                    :preview-src-list="[staticFileUrl + item.filePath]"
                    :src="staticFileUrl+item.filePath"
                    hide-on-click-modal
                    style="height: 80px;width: 100%;">
                  <template #error>
                    <div class="w-full h-full flex items-center justify-center">
                      <el-icon :size="50">
                        <icon-picture/>
                      </el-icon>
                    </div>
                  </template>
                </el-image>
                <div class="absolute bottom-0 left-0 hidden group-hover:block bg-black bg-opacity-40 w-full h-6 text-white text-xs">
                  <div class="flex items-center justify-center px-1 h-full">
                    <div v-if="massStore.massAdd === 'mass'" class="w-full text-center" @click="handleSelected(item)">选择</div>
                    <div v-else class="w-full text-center" @click="handleSend(item)">发送</div>
                  </div>
                </div>
              </div>
              <div class="text-center mt-2">
                <div class="w-full truncate text-xs">{{ item.name }}</div>
              </div>
            </template>

            <!--文件夹-->
            <div v-else class="bg-white duration-200 cursor-pointer">
              <div v-if="owner" class="w-full h-4 flex items-center justify-end">
                <el-dropdown trigger="click" @command="handleDirCommand">
                  <span class="el-dropdown-link">
                    <el-icon :size="16" class=" cursor-pointer">
                      <MoreFilled/>
                    </el-icon>
                  </span>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{name:'renameDir',id: item.id}">重命名</el-dropdown-item>
                      <el-dropdown-item :command="{name:'delDir',id: item.id}">删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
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
              <div v-if="owner" class="w-full h-4 flex items-center justify-end">
                <el-dropdown :disabled="!owner" trigger="click" @command="handleFileCommand">
                    <span class="el-dropdown-link">
                      <el-icon :size="16" class=" cursor-pointer">
                        <MoreFilled/>
                      </el-icon>
                    </span>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{name: 'renameFile',id: item.id}">重命名</el-dropdown-item>
                      <el-dropdown-item :command="{name: 'delFile',id: item.id}">删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
              <div class="group relative flex justify-center items-center">
                <el-image :src="getFileIcon(item.filePath)" style="width: auto; height: 80px;">
                  <template #error>
                    <div class="w-full h-full flex items-center justify-center">
                      <el-icon :size="50">
                        <icon-picture/>
                      </el-icon>
                    </div>
                  </template>
                </el-image>
                <div class="absolute bottom-0 left-0 hidden group-hover:block bg-black bg-opacity-40 w-full h-6 text-white text-xs">
                  <div class="flex items-center justify-between px-1 h-full">
                    <div v-if="massStore.massAdd === 'mass'" class="" @click="handleSelected(item)">选择</div>
                    <div v-else class="" @click="handleSend(item)">发送</div>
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
              <div v-if="owner" class="w-full h-4 flex items-center justify-end">
                <el-dropdown trigger="click" @command="handleDirCommand">
                  <span class="el-dropdown-link">
                    <el-icon :size="16" class=" cursor-pointer">
                    <MoreFilled/>
                    </el-icon>
                  </span>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{name:'renameDir',id: item.id}">重命名</el-dropdown-item>
                      <el-dropdown-item :command="{name:'delDir',id: item.id}">删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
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
              <div v-if="owner" class="w-full h-4 flex items-center justify-end">
                <el-dropdown trigger="click" @command="handleFileCommand">
                    <span class="el-dropdown-link">
                      <el-icon :size="16" class=" cursor-pointer">
                        <MoreFilled/>
                      </el-icon>
                    </span>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{name: 'renameFile',id: item.id}">重命名</el-dropdown-item>
                      <el-dropdown-item :command="{name: 'delFile',id: item.id}">删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
              <div class="group relative flex justify-center items-center">
                <audio ref="audioRef" :src="staticFileUrl+item.filePath" controls hidden/>
                <el-image :src="audio" style="width: auto; height: 80px;">
                  <template #error>
                    <div class="w-full h-full flex items-center justify-center">
                      <el-icon :size="50">
                        <icon-picture/>
                      </el-icon>
                    </div>
                  </template>
                </el-image>
                <div class="absolute bottom-0 left-0 hidden group-hover:block bg-black bg-opacity-40 w-full h-6 text-white text-xs">
                  <div class="flex items-center justify-between px-1 h-full">
                    <div v-if="massStore.massAdd === 'mass'" class="" @click="handleSelected(item)">选择</div>
                    <div v-else class="" @click="handleSend(item)">发送</div>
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
              <div v-if="owner" class="w-full h-4 flex items-center justify-end">
                <el-dropdown trigger="click" @command="handleDirCommand">
                  <span class="el-dropdown-link">
                    <el-icon :size="16" class=" cursor-pointer">
                    <MoreFilled/>
                    </el-icon>
                  </span>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{name:'renameDir',id: item.id}">重命名</el-dropdown-item>
                      <el-dropdown-item :command="{name:'delDir',id: item.id}">删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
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
              <div v-if="owner" class="w-full h-4 flex items-center justify-end">
                <el-dropdown trigger="click" @command="handleFileCommand">
                    <span class="el-dropdown-link">
                      <el-icon :size="16" class=" cursor-pointer">
                        <MoreFilled/>
                      </el-icon>
                    </span>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{name: 'renameFile',id: item.id}">重命名</el-dropdown-item>
                      <el-dropdown-item :command="{name: 'delFile',id: item.id}">删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
              <div class="group relative flex justify-center items-center h-20">
                <video ref="videoRef" :controls="false" disablepictureinpicture :src="staticFileUrl+item.filePath" style="width: 100%; height: 100%; object-fit: fill" @contextmenu.prevent/>
                <div class="absolute bottom-0 left-0 hidden group-hover:block bg-black bg-opacity-40 w-full h-6 text-white text-xs">
                  <div class="flex items-center justify-between px-1 h-full">
                    <div v-if="massStore.massAdd === 'mass'" class="" @click="handleSelected(item)">选择</div>
                    <div v-else class="" @click="handleSend(item)">发送</div>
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
              <div v-if="owner" class="w-full h-4 flex items-center justify-end">
                <el-dropdown trigger="click" @command="handleDirCommand">
                  <span class="el-dropdown-link">
                    <el-icon :size="16" class=" cursor-pointer">
                      <MoreFilled/>
                    </el-icon>
                  </span>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{name:'renameDir',id: item.id}">重命名</el-dropdown-item>
                      <el-dropdown-item :command="{name:'delDir',id: item.id}">删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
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


  <!--预览-->
  <PreviewDialog
      :preview-item="previewItem"
      :preview-visible="previewDialog"
      @update:previewVisible="previewDialog=$event"/>

  <!--修改文件夹/文件名称弹窗-->
  <AddOrUpdateDirAndFileDialog
      :id="id"
      :dir-and-file-dialog-visible="dirAndFileDialogVisible"
      :name="dirFileName"
      :owner-type="owner"
      :parentId="parentId"
      :type="segmentedValue"
      @refresh="getAssetsList"
      @update:dirAndFileDialogVisible="dirAndFileDialogVisible=$event"/>
</template>

<style lang="scss" scoped>
:deep(.el-scrollbar__wrap) {
  overflow-x: hidden !important;
}
</style>
