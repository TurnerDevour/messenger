<script setup>
import {getTextscriptList} from "@/api/tenantTextScript.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";

const {tableHeight} = useTableHeight()
const scrollWrapperRef = ref()
const {availableHeight: chatLibraryScrollHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: scrollWrapperRef,
  minHeight: 180,
  offset: 0,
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
  chatLibDrawerVisible: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['update:chatLibDrawerVisible', 'selectSpeech'])

watch(() => props.chatLibDrawerVisible, (newValue) => {
  if (newValue) {
    refreshDrawerScrollHeight()
    getChatLibraryList()
  } else {
    clearTimeout(drawerHeightRefreshTimer)
  }
})


// 查询话术列表
const activeName = ref(['default']);
const chatLibraryList = ref([])
const loading = ref(false)
const getChatLibraryList = async () => {
  loading.value = true
  try {
    const res = await getTextscriptList({
      owner: null,
      keyTxt: null,
      typeId: null
    })

    if (res.status === 0) {
      chatLibraryList.value = res.data
      await refreshDrawerScrollHeight()
    }
  } catch (e) {
    chatLibraryList.value = []
    console.log(e)
  } finally {
    loading.value = false
  }
}

// 选择话术
const handleSelectSpeech = (speech) => {
  emit('update:chatLibDrawerVisible', false)
  emit('selectSpeech', speech)
}

const handleClose = () => {
  emit('update:chatLibDrawerVisible', false)
}

onBeforeUnmount(() => {
  clearTimeout(drawerHeightRefreshTimer)
})
</script>

<template>
  <CustomDrawer
      :model-value="chatLibDrawerVisible"
      :with-header="true"
      :show-close-icon="false"
      :show-footer="false"
      title="选择话术"
      size="30%"
      @close="handleClose"
      :destroy-on-close="true"
  >
    <div ref="scrollWrapperRef" class="h-full min-h-0">
      <el-scrollbar v-loading="loading" :height="chatLibraryScrollHeight">
        <div class="px-4">
          <el-collapse v-model="activeName" :accordion="false">
            <template v-if="chatLibraryList && chatLibraryList.length > 0">
              <el-collapse-item v-for="item in chatLibraryList" :key="item.id" :name="item.id">
                <template #title>
                  <div class="w-full flex">
                    <div class="flex-1 text-left">{{ item.name }}</div>
                  </div>
                </template>

                <el-scrollbar :max-height="200">
                  <div v-for="speech in item.tenantTextscriptList" :key="speech.id" class="flex items-center border-t py-2">
                    <div class="truncate flex-1">{{ speech.content }}</div>
                    <div class="flex items-center pl-2">
                      <el-link type="primary" underline="never" class="mr-2" @click="handleSelectSpeech(speech)">选择</el-link>
                    </div>
                  </div>
                </el-scrollbar>
              </el-collapse-item>
            </template>
            <template v-else>
              <el-empty description="暂无数据"/>
            </template>
          </el-collapse>
        </div>
      </el-scrollbar>
    </div>
  </CustomDrawer>
</template>

<style scoped lang="scss">
:deep(.el-collapse-item__content) {
  padding-bottom: 0;
}
</style>
