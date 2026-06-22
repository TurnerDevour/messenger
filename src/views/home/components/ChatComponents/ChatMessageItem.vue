<template>
  <div :class="['flex', 'items-start', 'w-full', multiSelectMode ? 'gap-2' : '']">
    <div
        v-if="multiSelectMode"
        :class="['w-6 flex-shrink-0 flex justify-center', isRevoked ? 'self-center' : 'pt-7']"
        @click="handleForwardCheckboxClick"
    >
      <el-checkbox
          :model-value="selected"
          :disabled="isForwardSelectionDisabled"
          @change="(checked) => emit('selectChange', item, checked)"
      />
    </div>

    <div :class="['flex', 'flex-col', `${isRevoked ? 'justify-center' : (isMe ? 'justify-end' : 'justify-start')}`, 'mb-4', 'w-full', 'min-w-0', 'flex-1']">

    <!-- 本人 -->
    <div v-if="isMe && !isRevoked" class="flex justify-end">
      <div class="flex flex-col items-end gap-1.5">
        <div class="flex justify-end text-xs text-gray-500 leading-5">
          <svg-icon v-if="item.isRead" icon-class="read" size="20" class="mr-1"/>
          <svg-icon v-else icon-class="unread" size="16" class="mr-1"/>
          <span>{{ item.creatorName }}</span>
          <span>{{ item.creator ? tenantAccountStore.userInfo?.id === item.creator ? '（我）' : '' : '（其他平台）' }}</span>
          <span class="ml-1">{{ timeString }}</span>
        </div>

        <div class="flex justify-end items-end gap-2">
          <div v-if="item.loading && !item.sendError" class="flex items-end">
            <el-icon class="is-loading" :size="16" color="#c6c6c6">
              <Loading/>
            </el-icon>
          </div>
          <div v-else-if="!item.loading && item.sendError" class="flex items-end">
            <el-tooltip class="box-item" effect="dark" placement="left">
              <template #content>
                <div class="text-xs max-w-96">{{ item.sendError }}</div>
              </template>
              <el-icon class="cursor-pointer" :size="16" color="#F56C6C">
                <WarningFilled/>
              </el-icon>
            </el-tooltip>
          </div>

          <session-dropdown-menu
              v-if="showDropdown && !multiSelectMode && item.msgType !== 'template'"
              :msg="item" class="self-end"
          />

          <div class="relative">
            <component :is="getComponentType(item)"
                       :item="item"
                       :isMe="true"
                       v-bind="childProps"
                       @preview="(i) => emit('preview', i)"
                       @download="(i) => emit('download', i)"
                       @imageLoad="emit('imageLoad')"
            />
          </div>
        </div>

        <!--原文-->
        <div v-if="item.lastTranslation" class="flex justify-end text-xs text-gray-500 max-w-96 break-all">
          <div class="flex p-2 bg-[#e9e9e9] w-fit rounded">
            <span class="whitespace-nowrap flex-shrink-0">原文：</span>
            <MessageTextRenderer :nodes="originalContentNodes" class="text-sm"/>
          </div>
        </div>
      </div>

      <!-- 头像 -->
      <div class="flex flex-col items-center ml-3">
        <el-image
            :src="staticFileUrl + item.channelAvatar"
            :preview-src-list="[staticFileUrl + item.channelAvatar]"
            hide-on-click-modal
            class="w-10 h-10 rounded-full"
        >
          <template #error>
            <img class="w-10 h-10 rounded" src="@/assets/images/avatar.png" alt=""/>
          </template>
        </el-image>
      </div>
    </div>

    <!-- 对方 -->
    <div v-else-if="!isMe && !isRevoked" class="flex justify-start">
      <!-- 头像 -->
      <div class="mr-3">
        <el-image
            :src="resolvedCounterpartAvatar ? staticFileUrl + resolvedCounterpartAvatar : ''"
            :preview-src-list="resolvedCounterpartAvatar ? [staticFileUrl + resolvedCounterpartAvatar] : []"
            hide-on-click-modal
            class="w-10 h-10 rounded-full"
        >
          <template #error>
            <img class="w-10 h-10 rounded-full" src="@/assets/images/avatar.png" alt=""/>
          </template>
        </el-image>
      </div>

      <div class="flex flex-col items-start gap-1.5">
        <div class="flex text-xs leading-5">
          <div class="mr-2">{{ resolvedCounterpartDisplayName }}</div>
          <div>{{ timeString }}</div>
          <div class="text-gray-400 ml-2" v-if="(tenantAccountStore.userInfo?.id !== item.readerId) && item.readerName">{{ item.readerName }}</div>
          <div v-if="item.isRead" class="text-gray-400 ml-2">已读</div>
        </div>

        <div class="flex justify-start items-end gap-2">
          <div class="relative">
            <component :is="getComponentType(item)"
                       :item="item"
                       :isMe="false"
                       v-bind="childProps"
                       @preview="(i) => emit('preview', i)"
                       @download="(i) => emit('download', i)"
                       @imageLoad="emit('imageLoad')"
            />
          </div>

          <div v-if="showTranslate && !isMe" class="self-end mb-1">
            <el-tooltip
                effect="dark"
                content="翻译"
                placement="top"
            >
              <img class="inline-block w-4 h-4 align-text-bottom cursor-pointer"
                   src="@/assets/images/comment_translate.png" alt="翻译"
                   @click="emit('translate', item)"
              />
            </el-tooltip>
          </div>

          <session-dropdown-menu v-if="showDropdown && !multiSelectMode" :msg="item" class="self-end"/>
        </div>

        <!--翻译-->
        <div v-if="item.translationLoading || item.lastTranslation" class="flex items-center max-w-96 break-all">
          <div :class="[
            'p-2 text-xs w-fit rounded flex items-center',
            item.translationLoading ? 'text-[#5861FE] bg-[#EEF0FF]' : 'text-gray-500 bg-[#e9e9e9]'
          ]">
            <template v-if="item.translationLoading">
              <el-icon class="is-loading mr-1" :size="12" color="#5861FE">
                <Loading/>
              </el-icon>
              <span>翻译中...</span>
            </template>
            <template v-else>
              <span>翻译：{{ item.lastTranslation }}</span>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- 撤回消息 -->
    <div v-else-if="isRevoked" class="flex text-xs text-gray-400 mb-1 justify-center w-full">
      <div class="text-center">{{ isMe ? '您' : '对方' }}撤回一条消息</div>
    </div>

    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue';
import {Loading, WarningFilled} from "@element-plus/icons-vue";
import {ElMessage} from "element-plus";
import SessionDropdownMenu from "@/views/home/components/SessionDropdownMenu.vue";
import {staticFileUrl} from "@/utils/config.js";
import {buildMessageRenderNodes} from "@/views/home/hooks/useMessageUtils.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useCustomerDisplayName} from "@/views/home/hooks/useCustomerDisplayName.js";
import MessageTextRenderer from "@/views/home/components/ChatComponents/MessageTextRenderer.vue";

import TextContent from './TextContent.vue';
import ImageContent from './ImageContent.vue';
import AudioContent from './AudioContent.vue';
import VideoContent from './VideoContent.vue';
import FileContent from './FileContent.vue';
import ReferContent from './ReferContent.vue';
import TemplateContent from './TemplateContent.vue';

const props = defineProps({
  item: {type: Object, required: true},
  playingId: String,
  remainingMap: Object,
  toggleAudio: Function,
  createOrGetAudio: Function,
  videoId: String,
  fileId: String,
  imageId: String,
  showDropdown: {type: Boolean, default: true},
  showTranslate: {type: Boolean, default: false},
  counterpartAvatar: {type: String, default: ''},
  counterpartDisplayName: {type: String, default: ''},
  multiSelectMode: {type: Boolean, default: false},
  selected: {type: Boolean, default: false},
})

const emit = defineEmits(['preview', 'download', 'imageLoad', 'translate', 'selectChange']);

const tenantAccountStore = useTenantAccountStore();
const sessionStore = useSessionStore();

const isMe = computed(() => props.item.messageDirection === 2);
const isRevoked = computed(() => props.item.otherContent?.revoke === 1);
const isForwardSelectable = computed(() => sessionStore.isForwardMessageSelectable(props.item));
const isForwardSelectionLimitReached = computed(() => {
  return isForwardSelectable.value && !props.selected && sessionStore.forwardSelectedMessages.length >= sessionStore.maxForwardSelectedMessages;
});
const isForwardSelectionDisabled = computed(() => !isForwardSelectable.value || isForwardSelectionLimitReached.value);
const timeString = computed(() => props.item.createTime.split(' ')[1]);
const displayCustomerName = useCustomerDisplayName(computed(() => sessionStore.detailInfo), '客户');
const originalContentNodes = computed(() => buildMessageRenderNodes(props.item.content, props.item));
const resolvedCounterpartAvatar = computed(() => props.counterpartAvatar || sessionStore.detailInfo?.avatar || '');
const resolvedCounterpartDisplayName = computed(() => props.counterpartDisplayName || displayCustomerName.value);

const childProps = computed(() => ({
  playingId: props.playingId,
  remainingMap: props.remainingMap,
  toggleAudio: props.toggleAudio,
  createOrGetAudio: props.createOrGetAudio,
  videoId: props.videoId,
  fileId: props.fileId,
  imageId: props.imageId
}));

const handleForwardCheckboxClick = () => {
  if (!isForwardSelectionLimitReached.value) return;

  ElMessage.error(`最多只能选择 ${sessionStore.maxForwardSelectedMessages} 条消息`);
}

const getComponentType = (item) => {
  switch (item.msgType) {
    case 'text':
      return TextContent;
    case 'refermsg':
      return ReferContent;
    case 'template':
      return TemplateContent;
    case 'attachment':
      const type = item.otherContent[0]?.type;
      if (type === 'image') return ImageContent;
      if (type === 'audio') return AudioContent;
      if (type === 'video') return VideoContent;
      if (type === 'file') return FileContent;
      if (type === 'template' || item.otherContent?.type === 'template') return TemplateContent;
      return TextContent;
    default:
      return TextContent;
  }
}
</script>

