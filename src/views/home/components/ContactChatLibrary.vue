<script setup>
import ChatLibrary from "../components/ChatLibrary.vue";
import FriendDetail from "@/views/home/components/FriendDetail.vue";
import {useSessionStore} from "@/store/modules/useSessionStore.js";

const sessionStore = useSessionStore()

const chatLibraryRef = ref() // chatLibrary组件的ref
const cronyInfoRef = ref() // friendDetail组件的ref
const tabActive = ref('friendDetail')
const handleTabClick = (tab) => {
  tabActive.value = tab.paneName
  chatLibraryRef.value.keyTxt = ''
  if (tab.paneName === 'quicklyApply') {
    chatLibraryRef.value.segmentedValue = 'my'
    chatLibraryRef.value.getChatLibraryList()
  } else if (tab.paneName === 'friendDetail') {
    if (sessionStore.detailInfo?.id) {
      cronyInfoRef.value?.getCronyDetail()
    }
  }
}

</script>

<template>
  <div class="chat-library-container flex h-full min-h-0 flex-col overflow-hidden">
    <el-tabs v-model="tabActive" class="library-tabs flex-1 min-h-0 flex flex-col" stretch @tab-click="handleTabClick">
      <el-tab-pane label="客户资料" name="friendDetail">
        <div class="h-full min-h-0 overflow-hidden">
          <friend-detail ref="cronyInfoRef"/>
        </div>
      </el-tab-pane>

      <el-tab-pane label="快速回复" name="quicklyApply">
        <div class="h-full min-h-0 overflow-hidden">
          <chat-library ref="chatLibraryRef"/>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped lang="scss">
@use "@/assets/scss/custom-theme";

:deep(.el-tabs__header) {
  height: 56px;
  margin: 0 10px 0;
  flex: 0 0 auto;
}

.library-tabs :deep(.el-tabs__content) {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.library-tabs :deep(.el-tab-pane) {
  height: 100%;
  overflow: hidden;
}
</style>
