<script setup>
import ContactChatLibrary from "@/views/home/components/ContactChatLibrary.vue";
import ChatHeader from "@/views/home/components/ChatHeader.vue";
import HomeContactVue from "@/views/home/components/HomeContact.vue";
import MenuGroup from "@/views/home/components/MenuGroup.vue";
import Chat from "@/views/home/components/Chat.vue";
import ChatInput from "@/views/home/components/ChatInput.vue";
import ForwardDialog from "@/views/home/dialog/ForwardDialog.vue";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {ElMessage} from "element-plus";

const sessionStore = useSessionStore();
const forwardDialogVisible = ref(false);

const handleForwardOneByOne = () => {
  if (sessionStore.forwardSelectedMessages.length === 0) {
    ElMessage.error('请先选择需要逐条转发的消息')
    return
  }

  forwardDialogVisible.value = true
}
</script>

<template>
  <el-card class="home-container">
    <!--左边内容部分-->
    <div class="left">
      <!--左侧菜单-->
      <!--<home-aside-menu/>-->
      <!--菜单分组-->
      <menu-group/>
      <!--联系人-->
      <home-contact-vue/>
    </div>

    <!--中间内容部分-->
    <div class="center">
      <!-- 头部区域 -->
      <div class="top shrink-0">
        <chat-header/>
      </div>
      <!-- 聊天区域 -->
      <chat/>
      <!--聊天输入区域-->
      <div class="bottom" v-if="sessionStore.detailInfo?.fansType === 1 && !sessionStore.multiMessageSelectMode">
        <chat-input/>
      </div>
      <!--消息多选-->
      <div v-else-if="sessionStore.detailInfo?.fansType === 1" class="bottom forward-action-bar">
        <div class="flex items-center justify-between w-full h-40 px-5 border-t bg-white">
          <div class="flex items-center">
            <button
                type="button"
                class="flex flex-col items-center justify-center text-xs leading-4 text-[#5861FE] transition disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="sessionStore.forwardSelectedMessages.length === 0"
                @click="handleForwardOneByOne"
            >
              <span class="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#F5F4FE] hover:bg-[#ECE9FF]">
                <svg-icon icon-class="forward" color="currentColor" size="24"/>
              </span>
              <span class="mt-2 whitespace-nowrap">逐条转发</span>
            </button>
          </div>

          <button
              type="button"
              class="flex h-8 w-8 items-center justify-center text-[#C8C4FF] transition hover:text-[#5861FE]"
              @click="sessionStore.exitMessageMultiSelect"
          >
            <svg-icon icon-class="close" color="currentColor" size="28"/>
          </button>
        </div>
      </div>
    </div>

    <!--右边内容部分-->
    <div class="right">
      <!--联系人聊天话术-->
      <contact-chat-library/>
    </div>

    <forward-dialog
        :forward-visible="forwardDialogVisible"
        :selected-messages="sessionStore.forwardSelectedMessages"
        @update:forwardVisible="forwardDialogVisible = $event"
    />
  </el-card>
</template>

<style scoped lang="scss">
:deep(.el-card__body) {
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 0;
  @apply flex
}

.home-container {
  display: flex;
  height: 100%;
  min-height: 0;
  overflow: hidden;

  .left {
    display: flex;
    min-height: 0;
    border-right: 1px solid #e5e7eb;
  }

  .center {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;

    .bottom {
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
    }

    .top {
      flex-shrink: 0;
    }
  }

  .right {
    width: 300px;
    min-height: 0;
    overflow: hidden;
    border-left: 1px solid #ebeef5;
  }
}
</style>
