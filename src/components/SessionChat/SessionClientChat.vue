<script lang="js" setup>
import dayjs from "dayjs";
import {staticFileUrl} from "@/utils/config.js";
import PreviewDialog from "@/views/home/dialog/PreviewDialog.vue";
import {debounce, handleDownload} from "@/utils/tools.js";
import {getMsgPage} from "@/api/fansMsg.js";
import useScrollbarAdapter from "@/hooks/useScrollbarAdapter.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {formatTime} from "@/views/home/hooks/useMessageUtils.js";
import ChatMessageItem from "@/views/home/components/ChatComponents/ChatMessageItem.vue";
import {useAudioPlayer} from "@/views/home/hooks/useAudioPlayer.js";
import UnifiedLoadingState from "@/components/UnifiedLoadingState/index.vue";
import useSessionAutoTranslate from "@/hooks/useSessionAutoTranslate.js";

const props = defineProps({
  sessionData: {
    type: Object,
    default: null,
  },
  fansType: {
    type: Number,
    default: 1,
  },
  active: {
    type: Boolean,
    default: false,
  },
  reloadKey: {
    type: [String, Number],
    default: '',
  },
  autoTranslateEnabled: {
    type: Boolean,
    default: false,
  },
  createSessionSnapshot: {
    type: Function,
    required: true,
  },
  isSessionSnapshotCurrent: {
    type: Function,
    required: true,
  },
  pageSize: {
    type: Number,
    default: 20,
  },
  useScrollbar: {
    type: Boolean,
    default: true,
  },
  showLoadingState: {
    type: Boolean,
    default: true,
  },
  emptyDescription: {
    type: String,
    default: '暂无消息',
  },
  hideMessageTypes: {
    type: Array,
    default: () => [],
  },
  resetAudioOnPreview: {
    type: Boolean,
    default: false,
  },
  resetAudioOnInactive: {
    type: Boolean,
    default: false,
  },
})

const tenantAccountStore = useTenantAccountStore()

const loading = ref(false)
const isSwitchingContact = ref(false)
const isScrollingUp = ref(false)
const pages = ref(0)
const pageCurrent = ref(1)
const chatContainer = ref()
const msgList = ref({})
const {getScrollTopFromEvent, setScrollTop, getScrollHeight} = useScrollbarAdapter(chatContainer)
const {
  getCurrentTargetLanguage,
  suppressAutoTranslateTemporarily,
  isAutoTranslateSuppressed,
  translateMessageItem,
  translateVisibleMessages,
} = useSessionAutoTranslate({
  chatContainer,
  msgList,
  isAutoTranslatableMessage: (item) => item?.messageDirection === 1 && ['text', 'refermsg'].includes(item?.msgType),
  createSessionSnapshot: () => props.createSessionSnapshot(),
  isSessionSnapshotCurrent: (snapshot) => props.isSessionSnapshotCurrent(snapshot),
  isAutoTranslateEnabled: () => props.autoTranslateEnabled,
})

const resetChatState = () => {
  pageCurrent.value = 1
  pages.value = 0
  msgList.value = {}
}

const hasMessages = computed(() => Object.keys(msgList.value).length > 0)
const isInitialLoading = computed(() => loading.value && !hasMessages.value)
const isLoadingMore = computed(() => loading.value && hasMessages.value)
const hiddenMessageTypeSet = computed(() => new Set(props.hideMessageTypes))
const counterpartAvatar = computed(() => props.sessionData?.avatar || '')
const counterpartDisplayName = computed(() => props.sessionData?.remarkName || props.sessionData?.nickName || '客户')

const getChatLineMsgList = async (isInitialLoad = false) => {
  if (loading.value) return;
  loading.value = true;
  try {
    const res = await getMsgPage({
      channelId: props.sessionData?.channelId,
      channelUserId: props.sessionData?.channelUserId,
      fansType: props.fansType,
      page: {
        current: pageCurrent.value,
        size: props.pageSize,
      },
    })
    pages.value = res.data.pages;
    if (res.data.records.length > 0) {
      const newMsgList = res.data.records.reverse();

      newMsgList.forEach(msg => {
        if (msg.otherContent && typeof msg.otherContent === 'string') {
          try {
            msg.otherContent = JSON.parse(msg.otherContent);
          } catch (e) {
            msg.otherContent = {};
          }
        }
        if (msg.otherContent && msg.otherContent['isSensitiveHit']) {
          msg.sensitiveHitList = msg.otherContent['sensitiveHit']?.map(word => ({word}));
        }
        if (msg.otherContent && msg.otherContent['isProhibitedHit']) {
          msg.prohibitedHitList = msg.otherContent['prohibitedHit']?.map(word => ({word}));
        }
        if (msg.msgType === 'refermsg' && msg.otherContent?.otherContent && typeof msg.otherContent.otherContent === 'string') {
          try {
            msg.otherContent.otherContent = JSON.parse(msg.otherContent.otherContent);
          } catch (e) {
            msg.otherContent.otherContent = [];
          }
          if (msg.otherContent.otherContent[0]?.type === 'audio') {
            nextTick(() => {
              const src = staticFileUrl + msg.otherContent.otherContent[0]?.path;
              const audio = new Audio(src);
              audio.addEventListener('loadedmetadata', () => {
                const ms = Math.ceil(audio.duration * 1000);
                msg.otherContent.otherContent[0].duration = ms;
                msg.otherContent.otherContent[0].durationFormatted = formatTime(ms);
                msg.otherContent.otherContent[0].bars = getBars(ms, msg.id)
                remainingMap[msg.id] = ms
              });
            });
          }
        }

        if (
            msg.msgType === 'attachment' &&
            msg.otherContent[0]?.type === 'audio'
        ) {
          nextTick(() => {
            const src = staticFileUrl + msg.otherContent[0]?.path;
            const audio = new Audio(src);
            audio.addEventListener('loadedmetadata', () => {
              const ms = Math.ceil(audio.duration * 1000);
              msg.otherContent[0].duration = ms;
              msg.otherContent[0].durationFormatted = formatTime(ms);
              msg.otherContent[0].bars = getBars(ms, msg.id)
              remainingMap[msg.id] = ms
            });
          });
        }
      });

      const grouped = {};
      newMsgList.forEach(msg => {
        const dateKey = dayjs(msg.createTime).format('YYYY-MM-DD');
        if (!grouped[dateKey]) {
          grouped[dateKey] = {list: []};
        }
        grouped[dateKey].list.push(msg);
      });

      if (isInitialLoad) {
        msgList.value = grouped;
      } else {
        const oldMsgList = msgList.value;
        Object.keys(grouped).forEach(dateKey => {
          if (oldMsgList[dateKey]) {
            oldMsgList[dateKey].list = [...grouped[dateKey].list, ...oldMsgList[dateKey].list];
          } else {
            oldMsgList[dateKey] = grouped[dateKey];
          }
        });
        msgList.value = {...oldMsgList};
      }
      pageCurrent.value++;
    } else {
      msgList.value = {};
    }
  } catch (e) {
    pages.value = 0;
    msgList.value = {};
  } finally {
    loading.value = false;
  }
};

const handleScrollTop = debounce(async (event) => {
  isScrollingUp.value = true;
  if (isSwitchingContact.value) return;
  const scrollTop = getScrollTopFromEvent(event)
  const sessionSnapshot = props.createSessionSnapshot()

  if (props.autoTranslateEnabled && !isAutoTranslateSuppressed()) {
    void translateVisibleMessages(sessionSnapshot)
  }

  if (pages.value === 1) return;
  if (scrollTop === 0 && pageCurrent.value <= pages.value) {
    await getChatLineMsgList();

    if (!props.isSessionSnapshotCurrent(sessionSnapshot)) {
      return
    }

    suppressAutoTranslateTemporarily(400)
    setScrollTop(1000)
    void nextTick(() => translateVisibleMessages(sessionSnapshot, {ignoreSuppression: true}))
  }
}, 100)

const previewVisible = ref(false)
const previewItem = ref(null)
const handlePreview = (item) => {
  if (props.resetAudioOnPreview) {
    resetAudio();
  }

  previewItem.value = {
    type: item.msgType === 'refermsg' ? item.otherContent?.otherContent[0]?.type : item.otherContent[0]?.type,
    path: item.msgType === 'refermsg' ? item.otherContent?.otherContent[0]?.path : item.otherContent[0]?.path
  }
  previewVisible.value = true
}

let scrollAttempts = 0;
const handleScrollBottom = () => {
  const MAX_ATTEMPTS = 5;
  const SCROLL_DELAY = 200;

  suppressAutoTranslateTemporarily(MAX_ATTEMPTS * SCROLL_DELAY + 300)
  _scroll();
  scrollAttempts = 0;

  const attemptScroll = () => {
    if (scrollAttempts >= MAX_ATTEMPTS) return;

    _scroll();
    scrollAttempts++;
    setTimeout(attemptScroll, SCROLL_DELAY);
  };

  setTimeout(attemptScroll, SCROLL_DELAY);
}
const _scroll = () => {
  setScrollTop(getScrollHeight())
};

const {
  playingId,
  remainingMap,
  toggleAudio,
  createOrGetAudio,
  resetAudio
} = useAudioPlayer();

const getBars = (duration, id) => {
  const MAX_BARS = 30
  const ms = duration ?? remainingMap[id] ?? 0
  const sec = Math.max(Math.ceil(ms / 1000), 1)
  const count = Math.min(sec, MAX_BARS)
  return Array.from({length: count}, () => Math.floor(Math.random() * 8) + 4)
}
const onDownload = (item) => {
  const fileData = item.otherContent[0];
  handleDownload(fileData.type, fileData.name, fileData.path);
};

const audioId = ref('')
const imageId = ref('')
const videoId = ref('')
const fileId = ref('')

const handleImageLoad = () => {
  if (isScrollingUp.value) return;
  handleScrollBottom();
}

const handleTranslateMsg = async (item) => {
  await translateMessageItem(item, {
    sessionSnapshot: props.createSessionSnapshot(),
    targetLanguage: getCurrentTargetLanguage(),
    force: true,
  })
}

const loadCurrentChatMessages = async () => {
  if (!props.active || !props.sessionData?.channelUserId) {
    return
  }

  const sessionSnapshot = props.createSessionSnapshot()

  resetChatState()
  await getChatLineMsgList(true)

  if (!props.isSessionSnapshotCurrent(sessionSnapshot)) {
    return
  }

  handleScrollBottom()
  await nextTick()
  void translateVisibleMessages(sessionSnapshot, {ignoreSuppression: true})
}

watch([
  () => props.active,
  () => props.reloadKey,
], async ([active]) => {
  if (!active) {
    if (props.resetAudioOnInactive) {
      resetAudio();
    }
    return;
  }

  await loadCurrentChatMessages()
}, {immediate: true});

watch(() => props.autoTranslateEnabled, (enabled) => {
  if (!enabled) return

  void nextTick(() => translateVisibleMessages(props.createSessionSnapshot(), {ignoreSuppression: true}))
})

watch(() => tenantAccountStore.userInfo?.nativeLanguage, (newLanguage, oldLanguage) => {
  if (!newLanguage || newLanguage === oldLanguage || !props.autoTranslateEnabled) return

  void nextTick(() => translateVisibleMessages(props.createSessionSnapshot(), {ignoreSuppression: true}))
})
</script>

<template>
  <div class="chat-container relative w-full h-svh overflow-hidden">
    <el-scrollbar v-if="useScrollbar" ref="chatContainer" class="h-full" @scroll="handleScrollTop">
      <div class="flex flex-col border-r min-h-full">
        <div class="py-2">
          <div v-if="showLoadingState && isLoadingMore" class="flex items-center gap-2 px-4 pb-1.5 pt-2.5 text-xs leading-none text-[#909399]">
            <div class="flex-1"></div>
            <UnifiedLoadingState inline text="加载中..." card-class="bg-transparent px-0 py-1.5 text-primary shadow-none" />
            <div class="flex-1"></div>
          </div>

          <div v-if="hasMessages">
            <template v-for="date in Object.keys(msgList).sort()" :key="date">
              <div class="flex justify-center my-2">
                <div style="background-color: #f2f2f2;color: #999;padding: 6px 8px" class="text-xs">
                  <span>{{ date }}</span>
                </div>
              </div>

              <template v-for="item in msgList[date].list" :key="item.id">
                <div v-if="!hiddenMessageTypeSet.has(item.msgType)" class="px-2" :data-chat-msg-id="item.id">
                  <ChatMessageItem
                      :item="item"
                      :playing-id="playingId"
                      :remaining-map="remainingMap"
                      :audio-id="audioId"
                      :image-id="imageId"
                      :video-id="videoId"
                      :file-id="fileId"
                      :show-dropdown="false"
                      :show-translate="['text', 'refermsg'].includes(item.msgType)"
                      :toggle-audio="toggleAudio"
                      :create-or-get-audio="createOrGetAudio"
                      :counterpart-avatar="counterpartAvatar"
                      :counterpart-display-name="item.groupMemberDisplayName || item.groupMemberNickName || counterpartDisplayName"
                      @preview="handlePreview"
                      @download="onDownload"
                      @imageLoad="handleImageLoad"
                      @translate="handleTranslateMsg"
                  />
                </div>
              </template>
            </template>
          </div>
          <div v-else-if="!loading" class="flex flex-col items-center justify-center h-full mt-20">
            <el-empty :description="emptyDescription"/>
          </div>
        </div>
      </div>
    </el-scrollbar>

    <div
        v-else
        ref="chatContainer"
        class="flex flex-col w-full h-svh overflow-y-auto"
        @scroll="handleScrollTop"
    >
      <div class="flex flex-col relative border-r min-h-full">
        <div class="py-2">
          <div v-if="hasMessages">
            <template v-for="date in Object.keys(msgList).sort()" :key="date">
              <div class="flex justify-center my-2">
                <div style="background-color: #f2f2f2;color: #999;padding: 6px 8px" class="text-xs">
                  <span>{{ date }}</span>
                </div>
              </div>

              <template v-for="item in msgList[date].list" :key="item.id">
                <div v-if="!hiddenMessageTypeSet.has(item.msgType)" class="px-2" :data-chat-msg-id="item.id">
                  <ChatMessageItem
                      :item="item"
                      :playing-id="playingId"
                      :remaining-map="remainingMap"
                      :audio-id="audioId"
                      :image-id="imageId"
                      :video-id="videoId"
                      :file-id="fileId"
                      :show-dropdown="false"
                      :show-translate="['text', 'refermsg'].includes(item.msgType)"
                      :toggle-audio="toggleAudio"
                      :create-or-get-audio="createOrGetAudio"
                      :counterpart-avatar="counterpartAvatar"
                      :counterpart-display-name="item.groupMemberDisplayName || item.groupMemberNickName || counterpartDisplayName"
                      @preview="handlePreview"
                      @download="onDownload"
                      @imageLoad="handleImageLoad"
                      @translate="handleTranslateMsg"
                  />
                </div>
              </template>
            </template>
          </div>
          <div v-else-if="!loading" class="flex flex-col items-center justify-center h-full mt-20">
            <el-empty :description="emptyDescription"/>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showLoadingState && isInitialLoading" class="absolute inset-0 z-10">
      <UnifiedLoadingState overlay text="加载中..." />
    </div>

    <preview-dialog
        :preview-item="previewItem"
        :preview-visible="previewVisible"
        @update:previewVisible="previewVisible = $event"
    />
  </div>
</template>

<style scoped lang="scss">
.message-inline-renderer{
  white-space: pre-wrap;
  word-wrap: break-word;
  word-break: break-all;
  tab-size: 4;
  font-family: 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', 'Arial', sans-serif;
  font-size: 12px;
}

.static-code {
  width: 100%;
  display: flex;
  justify-content: center;
}

.static-code::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.8);
  z-index: 1;
}

.static-code::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
  pointer-events: none;
  background-image: repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(0, 0, 0, 0.3) 3px, rgba(0, 0, 0, 0.3) 5px);
}

.unread-separator {
  background-color: #f5f5f5;
  padding: 0.5rem 0;
  width: 100%;
  color: #6b7280;
  pointer-events: none;
}

.dashed-custom {
  border-right: 1px dashed #e5e7eb;
  border-image: repeating-linear-gradient(to bottom, #e5e7eb 0 8px, transparent 8px 10px) 1 100%;
}

.voice-bar {
  display: inline-block;
  border-radius: 999px;
  transform-origin: center center;
  will-change: transform, opacity;
}

.voice-bar--playing {
  animation-name: voiceWave;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}

@keyframes voiceWave {
  0% {
    transform: scaleY(0.7);
    opacity: 0.75;
  }
  25% {
    transform: scaleY(1.35);
    opacity: 1;
  }
  50% {
    transform: scaleY(0.85);
    opacity: 0.85;
  }
  75% {
    transform: scaleY(1.2);
    opacity: 1;
  }
  100% {
    transform: scaleY(0.7);
    opacity: 0.75;
  }
}
</style>

