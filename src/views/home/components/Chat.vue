<script lang="js" setup>
import PreviewDialog from "@/views/home/dialog/PreviewDialog.vue";
import ReplyCommentsDialog from "@/views/home/dialog/ReplyCommentDialog.vue";
import ChatMessageItem from "@/views/home/components/ChatComponents/ChatMessageItem.vue";
import ChatCommentItem from "@/views/home/components/ChatComponents/ChatCommentItem.vue";
import UnifiedLoadingState from "@/components/UnifiedLoadingState/index.vue";
import {useChat} from "@/views/home/hooks/useChat.js";

const {
  sessionStore,
  loading,
  isLoadingMore,
  chatContainer,
  msgList,
  videoId,
  fileId,
  imageId,
  playingId,
  remainingMap,
  toggleAudio,
  createOrGetAudio,
  handleScrollTop,
  showUnreadSeparator,
  firstUnreadMsgId,
  handlePreview,
  handleDownload,
  handleImageLoad,
  replyComments,
  likeComments,
  unlikeComments,
  hideComments,
  showComments,
  delComments,
  viewOriginalPost,
  handleTranslateMsg,
  previewItem,
  previewVisible,
  replyCommentsVisible,
  replyCommentsObj,
  refreshList,
} = useChat()
</script>

<template>
  <div class="chat-container relative flex flex-1 min-h-0 w-full border-r">
    <el-scrollbar
        ref="chatContainer"
        class="flex-1 min-h-0"
        @scroll="handleScrollTop"
    >
      <div class="relative flex flex-col px-3 py-3">
        <div v-if="isLoadingMore" class="flex items-center gap-2 px-2 pb-2 pt-1 text-xs leading-none text-[#909399]">
          <div class="flex-1"></div>
          <UnifiedLoadingState inline text="加载中..." card-class="bg-transparent px-0 py-1.5 text-primary shadow-none"/>
          <div class="flex-1"></div>
        </div>

        <div v-if="Object.keys(msgList).length > 0">
          <template v-for="date in Object.keys(msgList).sort()" :key="date">
            <div class="flex justify-center py-2">
              <div class="rounded-full bg-[#f5f6f8] px-[10px] py-[6px] text-xs leading-none text-[#909399]">
                <span>{{ date }}</span>
              </div>
            </div>
            <template v-for="item in msgList[date].list" :key="item.id">
              <!--普通消息列表-->
              <template v-if="sessionStore.detailInfo?.fansType === 1">
                <template v-if="showUnreadSeparator && firstUnreadMsgId === item.id">
                  <div class="my-2.5 flex w-full items-center justify-center rounded-[10px] bg-[#f5f5f5] py-2.5 text-xs text-gray-500 pointer-events-none">
                    以下为未读消息
                  </div>
                </template>

                <div :data-chat-msg-id="item.id">
                  <ChatMessageItem
                      :item="item"
                      :playingId="playingId"
                      :remainingMap="remainingMap"
                      :toggleAudio="toggleAudio"
                      :createOrGetAudio="createOrGetAudio"
                      :videoId="videoId"
                      :fileId="fileId"
                      :imageId="imageId"
                      :multi-select-mode="sessionStore.multiMessageSelectMode"
                      :selected="sessionStore.forwardSelectedMessageIds.includes(item.id)"
                      @preview="handlePreview"
                      @download="(i) => handleDownload(i.otherContent[0]?.type, i.otherContent[0]?.name, i.otherContent[0]?.path)"
                      @imageLoad="handleImageLoad"
                      @selectChange="sessionStore.toggleForwardSelectedMessage"
                  />
                </div>
              </template>

              <!--评论消息列表-->
              <template v-else-if="sessionStore.detailInfo?.fansType === 3">
                <ChatCommentItem
                    v-if="item.msgType === 'comment'"
                    :item="item"
                    @reply="replyComments"
                    @like="likeComments"
                    @unlike="unlikeComments"
                    @hide="hideComments"
                    @show="showComments"
                    @delete="delComments"
                    @viewPost="viewOriginalPost"
                    @translate="handleTranslateMsg"
                />
              </template>
            </template>
          </template>

        </div>
        <template v-else>
          <div class="py-8">
            <el-empty v-if="!loading || isLoadingMore" description="暂无数据"/>
          </div>
        </template>
      </div>
    </el-scrollbar>

    <div v-if="loading && !isLoadingMore" class="absolute inset-0 z-10">
      <UnifiedLoadingState overlay text="加载中..."/>
    </div>

    <!--预览Dialog-->
    <preview-dialog
        :preview-item="previewItem"
        :preview-visible="previewVisible"
        @update:previewVisible="previewVisible = $event"
    />

    <!--回复评论Dialog-->
    <ReplyCommentsDialog
        :reply-visible="replyCommentsVisible"
        :reply-item="replyCommentsObj"
        @update:replyVisible="replyCommentsVisible = $event"
        @refreshComments="refreshList"
    />
  </div>
</template>

