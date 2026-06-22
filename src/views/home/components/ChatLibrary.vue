<script setup>
import {deleteTextscript, deleteType, getTextscriptList} from "@/api/tenantTextScript.js";
import {ElMessage, ElMessageBox} from "element-plus";
import AddOrUpdateChatLibraryDialog from "@/views/home/dialog/AddOrUpdateChatLibraryDialog.vue";
import AddOrUpdateSpeechDialog from "@/views/home/dialog/AddOrUpdateSpeechDialog.vue";
import SendChatLibraryDialog from "@/views/home/dialog/SendChatLibraryDialog.vue";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {Delete, Edit, Plus, Search} from "@element-plus/icons-vue";

const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const scrollWrapperRef = ref()
const {availableHeight: chatLibraryScrollHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: scrollWrapperRef,
  observeRefs: [pageControlsRef],
  minHeight: 180,
  offset: 0,
})
const sessionStore = useSessionStore()
const tenantAccountStore = useTenantAccountStore()


const activeName = ref(['default']);
const keyTxt = ref('')
const segmentedValue = ref('my')
const chatLibraryList = ref([])
const segmentedOptions = [
  {
    label: '我的话术',
    value: 'my',
    disabled: false
  },
  {
    label: '公共话术',
    value: 'public',
    disabled: false
  }
]
// 切换话术
const handleSegmented = (val) => {
  segmentedValue.value = val
  keyTxt.value = ''
  getChatLibraryList()
}

// 查询话术列表
const getChatLibraryList = async () => {
  const res = await getTextscriptList({
    owner: segmentedValue.value === 'my' ? tenantAccountStore.userInfo?.id : null,
    keyTxt: keyTxt.value,
    typeId: null
  })
  try {
    if (res.status === 0) {
      chatLibraryList.value = res.data
    }
  } catch (e) {
    chatLibraryList.value = []
    console.log(e)
  }
}
// 新增分组
const groupId = ref(null)
const groupRow = ref(null)
const addOrUpdateChatLibraryVisible = ref(false)
const handleAddGroup = () => {
  groupId.value = null
  groupRow.value = null
  addOrUpdateChatLibraryVisible.value = true
}
// 编辑分组
const handleEditGroup = (item) => {
  groupId.value = item.id
  groupRow.value = item
  addOrUpdateChatLibraryVisible.value = true
}
// 删除分组
const handleDelGroup = (item) => {
  ElMessageBox.confirm('确定删除该分组吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    let res = await deleteType({id: item.id})
    try {
      if (res.status === 0) {
        await getChatLibraryList()
        ElMessage.success('删除成功')
      }
    } catch (e) {
      console.log(e)
    }
  }).catch(() => {

  })
}
// 新增话术
const speechId = ref(null)
const speechRow = ref(null)
const textscriptTypeId = ref(null)
const addOrUpdateSpeechVisible = ref(false)
const handleAddSpeech = (item) => {
  speechId.value = null
  speechRow.value = null
  textscriptTypeId.value = item.id
  addOrUpdateSpeechVisible.value = true
}
// 编辑话术
const handleEditSpeech = (item) => {
  speechId.value = item.textscriptId
  speechRow.value = item
  textscriptTypeId.value = item.typeId
  addOrUpdateSpeechVisible.value = true
}
// 删除话术
const handleDelSpeech = (item) => {
  ElMessageBox.confirm('确定删除该话术吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    const res = await deleteTextscript({id: item.textscriptId})
    try {
      if (res.status === 0) {
        await getChatLibraryList()
        ElMessage.success('删除成功')
      }
    } catch (e) {
      console.log(e)
    }
  }).catch(() => {

  })
}
//发送话术
let sendSpeechVisible = ref(false)
let speechObj = ref(null)
const handleSendSpeech = (item) => {
  if (!sessionStore.detailInfo) {
    ElMessage.error('请先选择会话联系人')
    return
  }
  speechObj.value = item
  sendSpeechVisible.value = true
}

// 监听是否需要刷新话术库
watch(() => sessionStore.isSaveChatLibrary, (newValue) => {
  if (newValue) {
    getChatLibraryList()
    sessionStore.isSaveChatLibrary = false
  }
})

defineExpose({
  keyTxt,
  segmentedValue,
  getChatLibraryList
})
</script>

<template>
  <div class="flex h-full min-h-0 flex-col overflow-hidden mx-2">
    <div ref="pageControlsRef" class="shrink-0">
      <el-segmented
          v-model="segmentedValue"
          :options="segmentedOptions"
          block
          @change="handleSegmented"
      />
      <!--搜索-->
      <el-input
          v-model="keyTxt"
          class="py-2"
          clearable
          placeholder="请输入分组名称/话术内容"
      >
        <template #append>
          <el-link underline="never" style="color: #FFFFFF" :icon="Search" @click="getChatLibraryList"/>
        </template>
      </el-input>
      <!--快捷操作-->
      <div v-if="segmentedValue === 'my'" class="mb-3 flex items-center">
        <span class="text-xs">快捷操作：</span>
        <el-button type="primary" size="small" @click="handleAddGroup">新增分组</el-button>
      </div>
    </div>
    <!--话术列表-->
    <div ref="scrollWrapperRef" class="flex-1 min-h-0 overflow-hidden">
      <el-scrollbar :height="chatLibraryScrollHeight">
        <el-collapse v-model="activeName" :accordion="false">
          <template v-if="chatLibraryList && chatLibraryList.length > 0">
            <el-collapse-item v-for="item in chatLibraryList" :key="item.id" :name="item.id">
              <template #title>
                <div class="w-full flex">
                  <div class="flex-1 text-left">{{ item.name }}</div>
                  <div v-if="segmentedValue === 'my'" class="flex items-center mr-5">
                    <el-link type="primary" underline="never" :icon="Plus" @click.stop.prevent="handleAddSpeech(item)"/>
                    <el-link type="primary" underline="never" class="mx-2" :icon="Edit" @click.stop.prevent="handleEditGroup(item)"/>
                    <el-link type="primary" underline="never" :icon="Delete" @click.stop.prevent="handleDelGroup(item)"/>
                  </div>
                </div>
              </template>

              <el-scrollbar :max-height="200">
                <div v-for="speech in item.tenantTextscriptList" :key="speech.id" class="flex items-center border-t py-2 cursor-pointer">
                  <div class="truncate flex-1" @click="handleSendSpeech(speech)">{{ speech.content }}</div>
                  <div v-if="segmentedValue === 'my'" class="flex items-center pl-2">
                    <el-link type="primary" underline="never" class="mr-2" :icon="Edit" @click="handleEditSpeech(speech)"></el-link>
                    <el-link type="primary" underline="never" :icon="Delete" @click="handleDelSpeech(speech)"></el-link>
                  </div>
                </div>
              </el-scrollbar>
            </el-collapse-item>
          </template>
          <template v-else>
            <el-empty description="暂无数据"/>
          </template>
        </el-collapse>
      </el-scrollbar>
    </div>

    <!--新增/编辑话术分组-->
    <add-or-update-chat-library-dialog
        :add-or-update-chat-library-visible="addOrUpdateChatLibraryVisible"
        :group-id="groupId"
        :group-row="groupRow"
        :owner="segmentedValue === 'my' ? 1 : null"
        @refresh="getChatLibraryList"
        @update:addOrUpdateChatLibraryVisible="addOrUpdateChatLibraryVisible = $event"
    />

    <!--新增/编辑话术-->
    <add-or-update-speech-dialog
        :add-or-update-speech-visible="addOrUpdateSpeechVisible"
        :owner="segmentedValue === 'my' ? 1 : null"
        :speech-id="speechId"
        :speech-row="speechRow"
        :textscript-type-id="textscriptTypeId"
        @refresh="getChatLibraryList"
        @update:addOrUpdateSpeechVisible="addOrUpdateSpeechVisible = $event"
    />

    <!--发送话术-->
    <send-chat-library-dialog
        :send-speech-visible="sendSpeechVisible"
        :speech="speechObj"
        @update:sendSpeechVisible="sendSpeechVisible = $event"
    />
  </div>
</template>

<style scoped lang="scss">
:deep(.el-input-group__append) {
  background-color: #5861FE;
}
</style>