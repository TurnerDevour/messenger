<script lang="js" setup>
import dayjs from "dayjs";
import {ElMessage, ElMessageBox} from "element-plus";
import {staticFileUrl} from "@/utils/config.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import ReplyCommentsDialog from "@/views/home/dialog/ReplyCommentDialog.vue";
import {debounce} from "@/utils/tools.js";
import {getMsgPage} from "@/api/fansMsg.js";
import {
  deleteFbpostComment,
  deleteInspostComment,
  hideFbpostComment,
  hideInspostComment,
  likeFbpostComment,
  showFbpostComment,
  showInspostComment,
  unlikeFbpostComment,
} from "@/api/insAndFbPost.js";
import useScrollbarAdapter from "@/hooks/useScrollbarAdapter.js";
import {formatTime} from "@/views/home/hooks/useMessageUtils.js";
import {useAudioPlayer} from "@/views/home/hooks/useAudioPlayer.js";
import UnifiedLoadingState from "@/components/UnifiedLoadingState/index.vue";
import useSessionAutoTranslate from "@/hooks/useSessionAutoTranslate.js";
import ChatCommentItem from "@/views/home/components/ChatComponents/ChatCommentItem.vue";

const props = defineProps({
  sessionData: {
    type: Object,
    default: null,
  },
  fansType: {
    type: Number,
    default: 3,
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
  emptyDescription: {
    type: String,
    default: '暂无数据',
  },
})

const sessionStore = useSessionStore();
const tenantAccountStore = useTenantAccountStore();

const loading = ref(false)
const isSwitchingContact = ref(false);
const isScrollingUp = ref(false);
const pages = ref(0)
const pageCurrent = ref(1)
const chatContainer = ref()
const msgList = ref({});
const {getScrollTopFromEvent, setScrollTop, getScrollHeight} = useScrollbarAdapter(chatContainer)
const {
  remainingMap,
  getBars,
  resetAudio,
} = useAudioPlayer();
const {
  getCurrentTargetLanguage,
  suppressAutoTranslateTemporarily,
  isAutoTranslateSuppressed,
  translateMessageItem,
  translateVisibleMessages,
} = useSessionAutoTranslate({
  chatContainer,
  msgList,
  isAutoTranslatableMessage: (item) => item?.msgType === 'comment',
  createSessionSnapshot: () => props.createSessionSnapshot(),
  isSessionSnapshotCurrent: (snapshot) => props.isSessionSnapshotCurrent(snapshot),
  isAutoTranslateEnabled: () => props.autoTranslateEnabled,
})

const displayCustomerName = computed(() => props.sessionData?.remarkName || props.sessionData?.nickName || '（其他平台）')
const customerAvatar = computed(() => `${staticFileUrl}${props.sessionData?.avatar || ''}`)
const resolvedChannelType = computed(() => sessionStore.detailInfo?.channelType || props.sessionData?.channelType || '')
const hasMessages = computed(() => Object.keys(msgList.value).length > 0)
const isInitialLoading = computed(() => loading.value && !hasMessages.value)
const isLoadingMore = computed(() => loading.value && hasMessages.value)

const resetCommentState = () => {
  pageCurrent.value = 1
  pages.value = 0
  msgList.value = {}
}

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

const handleTranslateMsg = async (item) => {
  await translateMessageItem(item, {
    sessionSnapshot: props.createSessionSnapshot(),
    targetLanguage: getCurrentTargetLanguage(),
    force: true,
  })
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

const refreshList = async () => {
  const sessionSnapshot = props.createSessionSnapshot()

  resetCommentState()
  await getChatLineMsgList(true)

  if (!props.isSessionSnapshotCurrent(sessionSnapshot)) {
    return
  }

  handleScrollBottom()
  await nextTick()
  void translateVisibleMessages(sessionSnapshot, {ignoreSuppression: true})
}

const hideComments = (item) => {
  ElMessageBox.confirm('确认隐藏该评论？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = sessionStore.detailInfo?.channelType === 'instagram'
        ? await hideInspostComment({msgId: item.id})
        : await hideFbpostComment({msgId: item.id})

      if (res.status === 0) {
        ElMessage.success('评论已隐藏');
        await refreshList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

const showComments = (item) => {
  ElMessageBox.confirm('确认显示该评论？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = sessionStore.detailInfo?.channelType === 'instagram'
        ? await showInspostComment({msgId: item.id})
        : await showFbpostComment({msgId: item.id})

      if (res.status === 0) {
        ElMessage.success('评论已显示');
        await refreshList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

const delComments = (item) => {
  ElMessageBox.confirm('确认删除该评论？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = sessionStore.detailInfo?.channelType === 'instagram'
        ? await deleteInspostComment({msgId: item.id})
        : await deleteFbpostComment({msgId: item.id})

      if (res.status === 0) {
        ElMessage.success('评论已删除');
        await refreshList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

const likeComments = async (item) => {
  try {
    const res = await likeFbpostComment({msgId: item.id})
    if (res.status === 0) {
      ElMessage.success('评论已点赞');
      await refreshList();
    }
  } catch (e) {
    console.log(e);
  }
}

const unlikeComments = async (item) => {
  try {
    const res = await unlikeFbpostComment({msgId: item.id})
    if (res.status === 0) {
      ElMessage.success('评论已取消点赞');
      await refreshList();
    }
  } catch (e) {
    console.log(e);
  }
}

const replyCommentsVisible = ref(false)
const replyCommentsObj = ref(null)
const replyComments = (item) => {
  replyCommentsObj.value = item
  replyCommentsVisible.value = true
}

const viewOriginalPost = (item) => {
  if (!item?.otherContent?.post?.postUrl) return
  window.open(item.otherContent.post.postUrl, '_blank')
}

const loadCurrentCommentMessages = async () => {
  if (!props.active || !props.sessionData?.channelUserId) {
    return
  }

  const sessionSnapshot = props.createSessionSnapshot()

  resetCommentState()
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
    resetAudio()
    return
  }

  await loadCurrentCommentMessages()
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
  <div class="relative h-svh w-full overflow-hidden">
    <el-scrollbar ref="chatContainer" class="h-full" @scroll="handleScrollTop">
      <div class="flex flex-col border-r min-h-full">
        <div class="py-2">
          <div v-if="isLoadingMore" class="flex items-center gap-2 px-4 pb-1.5 pt-2.5 text-xs leading-none text-[#909399]">
            <div class="flex-1"></div>
            <UnifiedLoadingState inline text="加载中..." card-class="bg-transparent px-0 py-1.5 text-primary shadow-none" />
            <div class="flex-1"></div>
          </div>

          <div class="mx-2" v-if="hasMessages">
            <template v-for="date in Object.keys(msgList).sort()" :key="date">
              <div class="flex justify-center my-2">
                <div class="rounded-full bg-[#f5f6f8] px-[10px] py-[6px] text-xs leading-none text-[#909399]">
                  <span>{{ date }}</span>
                </div>
              </div>

              <template v-for="item in msgList[date].list" :key="item.id">
                <div v-if="item.msgType === 'comment'" :data-chat-msg-id="item.id">
                  <ChatCommentItem
                      :item="item"
                      :customer-avatar="customerAvatar"
                      :customer-display-name="displayCustomerName"
                      :channel-type="resolvedChannelType"
                      :show-actions="false"
                      @reply="replyComments"
                      @like="likeComments"
                      @unlike="unlikeComments"
                      @hide="hideComments"
                      @show="showComments"
                      @delete="delComments"
                      @viewPost="viewOriginalPost"
                      @translate="handleTranslateMsg"
                  />
                </div>
              </template>
            </template>
          </div>
          <template v-else-if="!loading">
            <el-empty :description="emptyDescription"/>
          </template>
        </div>
      </div>
    </el-scrollbar>

    <div v-if="isInitialLoading" class="absolute inset-0 z-10">
      <UnifiedLoadingState overlay text="加载中..." />
    </div>
  </div>

  <ReplyCommentsDialog
      :reply-visible="replyCommentsVisible"
      :reply-item="replyCommentsObj"
      @update:replyVisible="replyCommentsVisible = $event"
      @refreshComments="refreshList"
  />
</template>


