<script setup lang="js">
import {ElMessage} from "element-plus";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {staticFileUrl} from "@/utils/config.js";
import foldImage from "@/assets/images/fold.png";
import audio from "@/assets/images/audio.png";
import {getFileIcon} from "@/utils/tools.js";
import {CirclePlus, Clock, Folder, FolderAdd, Loading, MoreFilled, Picture as IconPicture, Search} from "@element-plus/icons-vue";
import {tenantMaterialDeleteApi, tenantMaterialDeleteDirApi, tenantMaterialGetList, tenantMaterialUploadFileApi} from "@/api/tenantMaterial.js";
import AddOrUpdateDirAndFileDialog from "@/views/scriptAndMaterials/materialCentral/dialog/AddOrUpdateDirAndFileDialog.vue";
import PreviewDialog from "@/views/scriptAndMaterials/materialCentral/dialog/PreviewDialog.vue";

const fileTypeValue = ref('image')
const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const scrollWrapperRef = ref()
const {availableHeight: materialScrollHeight} = useAvailableHeight(tableHeight, [fileTypeValue], {
  containerRef: scrollWrapperRef,
  observeRefs: [pageControlsRef],
  minHeight: 180,
})
const owner = ref(null) // 1 个人素材库  null 公共素材库
const parentId = ref(null) // 当前文件夹id
const assetsNameValue = ref('') // 搜索关键字
const orderType = ref(1) //排序类型 orderType 1按创建时间倒排，2文件夹排在前面。
const previewItem = ref(null)
const foldList = ref([
  {
    id: null,
    name: `全部文件`
  }
])
const handleFileType = async (val) => {
  fileTypeValue.value = val
  foldList.value = [{
    id: null,
    name: `全部文件`
  }]
  parentId.value = null
  await getAssetsList()
}
const assetsList = ref([]) // 素材库列表
//获取素材库列表
const loading = ref(false)
const getAssetsList = async () => {
  loading.value = true
  try {
    const res = await tenantMaterialGetList({
      type: fileTypeValue.value,
      name: assetsNameValue.value,
      orderType: orderType.value,
      owner: owner.value,
      parentId: parentId.value
    })
    if (res.status === 0) {
      if (fileTypeValue.value === 'audio') {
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

/*****上传文件******/
const uploadRef = ref()
const validImageTypes = ['image/jpeg', 'image/png', 'image/jpg']
const validAudioTypes = ['audio/mp3', 'audio/mpeg']
const validVideoTypes = ['video/mp4']
const uploadQueue = ref([])
const isUploading = ref(false)
const beforeUpload = (file) => {
  if (fileTypeValue.value === 'image') {
    if (!validImageTypes.includes(file.type)) {
      ElMessage.error(`文件 ${file.name} 格式不支持，仅支持 JPG、PNG 格式`)
      return false
    }

    if (file.size / 1024 / 1024 > 2) {
      ElMessage.error(`文件 ${file.name} 大小超过2MB`)
      return false
    }
    return true

  } else if (fileTypeValue.value === 'audio') {
    if (!validAudioTypes.includes(file.type)) {
      ElMessage.error(`文件 ${file.name} 格式不支持，仅支持 MP3 格式`)
      return false
    }
    return true

  } else if (fileTypeValue.value === 'video') {
    if (!validVideoTypes.includes(file.type)) {
      ElMessage.error(`文件 ${file.name} 格式不支持，仅支持 MP4 格式`)
      return false
    }
    if (file.size / 1024 / 1024 > 20) {
      ElMessage.error(`文件 ${file.name} 大小超过20MB`)
      return false
    }
    return true

  } else if (fileTypeValue.value === 'file') {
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
  ElMessage.warning(typeMap[fileTypeValue.value] || '超出上传数量限制')
  uploadRef.value.clearFiles()
}
const processQueue = async () => {
  if (isUploading.value || uploadQueue.value.length === 0) return
  isUploading.value = true
  const option = uploadQueue.value.shift()
  const params = {
    type: fileTypeValue.value,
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
    processQueue()
  }
}
const handleUpload = (option) => {
  uploadQueue.value.push(option)
  processQueue()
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

//打开文件夹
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
  let audioSrc = staticFileUrl + item.filePath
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
const videoRef = ref()
const previewVisible = ref(false)
const handleVideoPlayer = (item) => {
  previewItem.value = item
  previewVisible.value = true
}


onMounted(() => {
  getAssetsList()
})
</script>

<template>
  <div class="h-full">
    <!--文件类型和搜索-->
    <div class="flex justify-between">
      <el-radio-group
          v-model="fileTypeValue"
          fill="#5861FE"
          @change="handleFileType"
      >
        <el-radio-button label="图片" value="image"/>
        <el-radio-button label="文件" value="file"/>
        <el-radio-button label="视频" value="video"/>
        <el-radio-button label="音频" value="audio"/>
      </el-radio-group>

      <el-input
          v-model="assetsNameValue"
          clearable
          placeholder="输入素材标题/文件夹名称"
          style="width: 300px"
          @input="getAssetsList"
      >
        <template #append>
          <el-button dark color="#5861FE" :icon="Search" @click="getAssetsList"/>
        </template>
      </el-input>
    </div>

    <div class="border border-gray-200 mt-4">
      <div ref="pageControlsRef">
        <!--快捷操作栏-->
        <div class="flex justify-between px-2 h-8 bg-[#F2F2F2]">
          <div class="flex items-center">
            <span class="text-xs">快捷操作：</span>
            <el-upload
                v-if="!isUploading"
                v-show="fileTypeValue!=='audio'"
                ref="uploadRef"
                :http-request="handleUpload"
                :before-upload="beforeUpload"
                :on-exceed="handleExceed"
                :show-file-list="false"
                :limit="9"
                multiple
                class="h-full flex items-center"
            >
              <el-icon :size="22" class="mr-4">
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
          </div>
          <div class="flex items-center">
            <span class="text-xs">排序：</span>
            <el-icon
                :color="orderType === 1 ? '#5861FE': ''"
                :size="22"
                class="cursor-pointer"
                @click="handleOrderSort(1)">
              <Clock/>
            </el-icon>
            <el-icon
                :color="orderType === 2 ? '#5861FE': ''"
                :size="22"
                class="ml-4 cursor-pointer"
                @click="handleOrderSort(2)">
              <Folder/>
            </el-icon>
          </div>
        </div>

        <!--面包屑导航-->
        <div class="my-2 mx-5 flex">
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
        <el-scrollbar v-loading="loading" class="px-2" :height="materialScrollHeight">
          <div :class="assetsList && assetsList.length>0 ? 'grid grid-cols-[repeat(auto-fill,_minmax(110px,_1fr))]  gap-2 mb-2' : ''">
            <!--图片-->
            <template v-if="fileTypeValue==='image'">
              <template v-if="assetsList && assetsList.length > 0">
                <div v-for="item in assetsList" :key="item.id" class="border relative bg-white p-2 rounded-lg hover:shadow-md duration-200 cursor-pointer">
                  <template v-if="!item.isGroup">
                    <div class="w-full h-4 flex items-center justify-end">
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
                    </div>
                    <div class="text-center mt-2">
                      <div class="w-full truncate text-xs">{{ item.name }}</div>
                    </div>
                  </template>

                  <!--文件夹-->
                  <div v-else class="bg-white duration-200 cursor-pointer">
                    <div class="w-full h-4 flex items-center justify-end">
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
            <template v-if="fileTypeValue==='file'">
              <template v-if="assetsList && assetsList.length > 0">
                <div v-for="(item,index) in assetsList" :key="item.id" class="border relative bg-white p-2 rounded-lg hover:shadow-md duration-200 cursor-pointer">
                  <template v-if="!item.isGroup">
                    <div class="w-full h-4 flex items-center justify-end">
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
                        <div class="flex items-center justify-center px-1 w-full h-full" @click="handleDownload(item)">
                          <span>下载</span>
                        </div>
                      </div>
                    </div>
                    <div class="text-center mt-2">
                      <div class="w-full text-xs truncate">{{ item.name }}</div>
                    </div>
                  </template>

                  <!--文件夹-->
                  <div v-else class="bg-white duration-200 cursor-pointer">
                    <div class="w-full h-4 flex items-center justify-end">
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

            <!--语音-->
            <template v-if="fileTypeValue==='audio'">
              <template v-if="assetsList && assetsList.length > 0">
                <div v-for="item in assetsList" :key="item.id" class="border relative bg-white p-2 rounded-lg hover:shadow-md duration-200 cursor-pointer">
                  <template v-if="!item.isGroup">
                    <div class="w-full h-4 flex items-center justify-end">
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
                        <div class="flex items-center justify-center px-1 w-full h-full" @click="handleAudioPlayer(item)">
                          <div class="">
                            <span v-if="item.playing">暂停</span>
                            <span v-else>播放</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div class="text-center mt-2">
                      <div class="w-full text-xs truncate">{{ item.name }}</div>
                    </div>
                  </template>

                  <!--文件夹-->
                  <div v-else class="bg-white duration-200 cursor-pointer">
                    <div class="w-full h-4 flex items-center justify-end">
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

            <!--视频-->
            <template v-if="fileTypeValue==='video'">
              <template v-if="assetsList && assetsList.length > 0">
                <div v-for="(item,index) in assetsList" :key="item.id" class="border relative bg-white p-2 rounded-lg hover:shadow-md duration-200 cursor-pointer">
                  <template v-if="!item.isGroup">
                    <div class="w-full h-4 flex items-center justify-end">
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
                        <div class="flex items-center justify-center px-1 w-full h-full" @click="handleVideoPlayer(item)">
                          <span>播放</span>
                        </div>
                      </div>
                    </div>
                    <div class="text-center mt-2">
                      <div class="w-full text-xs truncate">{{ item.name }}</div>
                    </div>
                  </template>

                  <!--文件夹-->
                  <div v-else class="bg-white duration-200 cursor-pointer">
                    <div class="w-full h-4 flex items-center justify-end">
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
          </div>
        </el-scrollbar>
      </div>
    </div>

    <!--预览-->
    <PreviewDialog
        :preview-item="previewItem"
        :preview-visible="previewVisible"
        @update:previewVisible="previewVisible=$event"
    />

    <!--修改文件夹/文件名称弹窗-->
    <AddOrUpdateDirAndFileDialog
        :id="id"
        :dir-and-file-dialog-visible="dirAndFileDialogVisible"
        :name="dirFileName"
        :owner-type="owner"
        :parentId="parentId"
        :type="fileTypeValue"
        @refresh="getAssetsList"
        @update:dirAndFileDialogVisible="dirAndFileDialogVisible=$event"
    />
  </div>
</template>