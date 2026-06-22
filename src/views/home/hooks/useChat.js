import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from "vue";
import dayjs from "dayjs";
import {ElMessage, ElMessageBox} from "element-plus";
import emitter from "@/hooks/useEventBus.js";
import useSessionRequestGuard from "@/hooks/useSessionRequestGuard.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useRemindVoice} from "@/hooks/useRemindVoice.js";
import {FANS_READ, RE_TRANSLATE, RECORD_MSG, SEND_FAIL, SEND_NEW_MSG, SEND_SUCCESS, SYNC_FB_MSG, TRANSLATE, UPDATE_SESSION_LAST_MSG} from "@/utils/EventConfig.js";
import {debounce, handleDownload} from "@/utils/tools.js";
import {getMsgPage} from "@/api/fansMsg.js";
import {likeFbpostComment, showFbpostComment, showInspostComment, unlikeFbpostComment} from "@/api/insAndFbPost";
import {hideInspostComment, hideFbpostComment, deleteInspostComment, deleteFbpostComment} from "@/api/insAndFbPost.js";
import {translateCronyMsg} from "@/api/translate.js";
import useScrollbarAdapter from "@/hooks/useScrollbarAdapter.js";
import {useAudioPlayer} from "@/views/home/hooks/useAudioPlayer.js";

export function useChat() {
  const sessionStore = useSessionStore();
  const tenantAccountStore = useTenantAccountStore();
  const {begin: beginSessionRequest, invalidate: invalidateSessionRequest} = useSessionRequestGuard(sessionStore)
  const {playRemindVoice} = useRemindVoice();

  // 所需参数
  const loading = ref(false) // 是否加载中
  const loadingRequestCount = ref(0)
  const isSwitchingContact = ref(false); // 是否正在切换联系人
  const isScrollingUp = ref(false); // 是否正在向上滚动
  const isLoadingMore = ref(false)
  const pages = ref(0) // 总页数
  const pageCurrent = ref(1) // 当前页
  const pageSize = ref(20) // 每页显示条数
  const chatContainer = ref() // 聊天容器
  const msgList = ref({}); // 消息列表
  const videoId = ref('')
  const fileId = ref('')
  const imageId = ref('')

  const {getScrollTopFromEvent, setScrollTop, getScrollHeight, getScrollElement} = useScrollbarAdapter(chatContainer)

  const {playingId, remainingMap, toggleAudio, resetAudio, createOrGetAudio} = useAudioPlayer();
  const autoTranslatableMsgTypes = ['text', 'refermsg', 'comment']
  const translatingMsgIds = new Set()
  let autoTranslateSuppressedUntil = 0

  const suppressAutoTranslateTemporarily = (duration = 1200) => {
    autoTranslateSuppressedUntil = Date.now() + duration
  }

  const isAutoTranslateSuppressed = () => Date.now() < autoTranslateSuppressedUntil

  const getCurrentTargetLanguage = () => tenantAccountStore.userInfo?.nativeLanguage || null

  const canTranslateReceivedMessage = (item) => {
    if (item?.msgType === 'comment') return true
    return item?.messageDirection === 1
  }

  const isAutoTranslatableMessage = (item) => {
    return canTranslateReceivedMessage(item) && autoTranslatableMsgTypes.includes(item?.msgType)
  }

  const getAllMessages = () => {
    return Object.keys(msgList.value)
        .sort()
        .flatMap(dateKey => msgList.value[dateKey]?.list || [])
  }

  const findMessageById = (msgId) => {
    return getAllMessages().find(item => String(item.id) === String(msgId)) || null
  }

  const applyMessageTranslation = (msgId, translation, targetLanguage) => {
    const targetMsg = findMessageById(msgId)
    if (!targetMsg) return

    targetMsg.translationLoading = false
    targetMsg.lastTranslation = translation
    if (targetLanguage) {
      targetMsg.autoTranslatedLanguage = targetLanguage
    }
  }

  const getVisibleMessageIds = () => {
    const scrollElement = getScrollElement()
    if (!scrollElement) return []

    const containerRect = scrollElement.getBoundingClientRect()
    const messageNodes = scrollElement.querySelectorAll('[data-chat-msg-id]')

    return Array.from(messageNodes)
        .filter(node => {
          const rect = node.getBoundingClientRect()
          return rect.bottom >= containerRect.top && rect.top <= containerRect.bottom
        })
        .map(node => node.dataset.chatMsgId)
        .filter(Boolean)
  }

  const translateMessageItem = async (item, {
    sessionSnapshot = sessionStore.createSessionSnapshot(),
    targetLanguage = getCurrentTargetLanguage(),
    force = false,
    requireAutoTranslateEnabled = false,
  } = {}) => {
    if (!item?.id || !canTranslateReceivedMessage(item)) return
    if (requireAutoTranslateEnabled && !targetLanguage) return
    if (!force && targetLanguage && item.lastTranslation && item.autoTranslatedLanguage === targetLanguage) return
    if (translatingMsgIds.has(item.id)) return
    if (requireAutoTranslateEnabled && !sessionStore.autoTranslateEnabled) return

    translatingMsgIds.add(item.id)
    item.translationLoading = true

    try {
      const res = await translateCronyMsg({
        msgId: item.id
      })

      if (res.status !== 0) return
      if (!sessionStore.isSessionSnapshotCurrent(sessionSnapshot)) return
      if (requireAutoTranslateEnabled && !sessionStore.autoTranslateEnabled) return
      if (targetLanguage && targetLanguage !== getCurrentTargetLanguage()) return

      applyMessageTranslation(item.id, res.data.translation, targetLanguage)

      if (res.data?.detectedLanguages?.[0]) {
        emitter.emit(RE_TRANSLATE, res.data.detectedLanguages[0])
      }
    } catch (e) {
      console.log(e)
    } finally {
      item.translationLoading = false
      translatingMsgIds.delete(item.id)
    }
  }

  const translateVisibleMessages = async (sessionSnapshot = sessionStore.createSessionSnapshot(), {ignoreSuppression = false} = {}) => {
    if (!sessionStore.autoTranslateEnabled) return
    if (!ignoreSuppression && isAutoTranslateSuppressed()) return

    const targetLanguage = getCurrentTargetLanguage()
    if (!targetLanguage) return

    const visibleMessages = getVisibleMessageIds()
        .map(msgId => findMessageById(msgId))
        .filter(item => item && isAutoTranslatableMessage(item))
        .filter(item => item.autoTranslatedLanguage !== targetLanguage)

    if (!visibleMessages.length) return

    await Promise.allSettled(
        visibleMessages.map(item => translateMessageItem(item, {
          sessionSnapshot,
          targetLanguage,
          requireAutoTranslateEnabled: true,
        }))
    )
  }

  const startLoading = () => {
    loadingRequestCount.value += 1
    loading.value = true
  }

  const finishLoading = () => {
    loadingRequestCount.value = Math.max(loadingRequestCount.value - 1, 0)
    loading.value = loadingRequestCount.value > 0
  }

  /**
   * 获取消息列表
   * @param {boolean} isInitialLoad 是否是初始化加载
   * @param {{showLoading?: boolean}} [options={}] 额外选项
   * @param {boolean} [options.showLoading=true] 是否显示加载状态
   * @returns {Promise<void>}
   */
  const getChatMsgList = async (isInitialLoad = false, {showLoading = true} = {}) => {
    if (!isInitialLoad && isLoadingMore.value) return;

    const requestGuard = beginSessionRequest('chatMessages')
    if (!requestGuard.hasSession) {
      if (isInitialLoad) {
        pages.value = 0
        msgList.value = {}
      }
      return
    }

    const requestPage = isInitialLoad ? 1 : pageCurrent.value

    if (!isInitialLoad) {
      isLoadingMore.value = true
    }

    if (showLoading) {
      startLoading()
    }

    try {
      const res = await getMsgPage({
        channelUserId: sessionStore.detailInfo?.channelUserId,
        channelId: sessionStore.detailInfo?.channelId,
        channelType: sessionStore.detailInfo?.channelType,
        fansType: sessionStore.detailInfo?.fansType,
        refreshChannelFansMsg: true,
        page: {
          current: requestPage,
          size: pageSize.value,
        },
      })

      if (!requestGuard.isCurrent()) {
        return
      }

      pages.value = res.data.pages;
      if (res.data.records.length > 0) {
        const newMsgList = res.data.records.reverse();

        newMsgList.forEach(msg => {
          // 其他内容处理
          if (msg.otherContent && typeof msg.otherContent === 'string') {
            try {
              msg.otherContent = JSON.parse(msg.otherContent);
            } catch (e) {
              msg.otherContent = {};
            }
          }
          // 处理敏感词
          if (msg.otherContent && msg.otherContent['isSensitiveHit']) {
            msg.sensitiveHitList = msg.otherContent['sensitiveHit']?.map(word => ({word}));
          }
          // 处理违禁词
          if (msg.otherContent && msg.otherContent['isProhibitedHit']) {
            msg.prohibitedHitList = msg.otherContent['prohibitedHit']?.map(word => ({word}));
          }
          // 引用处理
          if (msg.msgType === 'refermsg' && msg.otherContent?.otherContent && typeof msg.otherContent.otherContent === 'string') {
            try {
              msg.otherContent.otherContent = JSON.parse(msg.otherContent.otherContent);
            } catch (e) {
              msg.otherContent.otherContent = [];
            }
          }
        });

        // 格式化时间并分组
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
        pageCurrent.value = requestPage + 1;
      } else {
        msgList.value = {};
      }
    } catch (e) {
      if (requestGuard.isCurrent()) {
        pages.value = 0;
        msgList.value = {};
      }
    } finally {
      if (!isInitialLoad) {
        isLoadingMore.value = false
      }

      if (showLoading) {
        finishLoading()
      }
    }
  };

  // 滚动到顶部加载更多消息
  const handleScrollTop = debounce(async (event) => {
    isScrollingUp.value = true;
    if (isSwitchingContact.value) return;
    const scrollTop = getScrollTopFromEvent(event)
    const sessionSnapshot = sessionStore.createSessionSnapshot()

    if (sessionStore.autoTranslateEnabled && !isAutoTranslateSuppressed()) {
      void translateVisibleMessages(sessionSnapshot)
    }

    if (sessionStore.detailInfo?.id) {
      if (pages.value === 1) return;
      if (scrollTop === 0 && pageCurrent.value <= pages.value) {
        await getChatMsgList();

        if (!sessionStore.isSessionSnapshotCurrent(sessionSnapshot)) {
          return
        }

        suppressAutoTranslateTemporarily(400)
        setScrollTop(1000)
        void nextTick(() => translateVisibleMessages(sessionSnapshot, {ignoreSuppression: true}))
      }
    }
  }, 100)

  const isSameMessage = (currentMsg, nextMsg) => {
    const comparableFields = ['id']

    return comparableFields.some((field) => {
      if (currentMsg?.[field] == null || nextMsg?.[field] == null) {
        return false
      }

      return String(currentMsg[field]) === String(nextMsg[field])
    })
  }

  const findExistingMessageEntry = (message) => {
    for (const dateKey of Object.keys(msgList.value)) {
      const list = msgList.value[dateKey]?.list || []
      const index = list.findIndex(item => isSameMessage(item, message))

      if (index !== -1) {
        return {
          dateKey,
          list,
          index,
          item: list[index],
        }
      }
    }

    return null
  }

  const sortMessageListByCreateTime = (list = []) => {
    list.sort((a, b) => dayjs(a.createTime).valueOf() - dayjs(b.createTime).valueOf())
  }

  // 添加消息到消息列表
  const addMessageToList = (data, additionalFields = {}) => {
    const dateKey = dayjs(data.createTime).format('YYYY-MM-DD');
    const msgObj = {
      ...data,
      ...additionalFields,
      createTime: dayjs(data.createTime).format('YYYY-MM-DD HH:mm:ss'),
    };

    const existingMessageEntry = findExistingMessageEntry(msgObj)

    if (existingMessageEntry) {
      const mergedMessage = {
        ...existingMessageEntry.item,
        ...msgObj,
      }

      existingMessageEntry.list.splice(existingMessageEntry.index, 1)

      if (!msgList.value[dateKey]) {
        msgList.value[dateKey] = {list: []}
      }

      msgList.value[dateKey].list.push(mergedMessage)

      if (existingMessageEntry.dateKey !== dateKey && existingMessageEntry.list.length === 0) {
        delete msgList.value[existingMessageEntry.dateKey]
      }

      sortMessageListByCreateTime(msgList.value[dateKey].list)
      msgList.value = {...msgList.value}
      return
    }

    if (!msgList.value[dateKey]) {
      msgList.value[dateKey] = {list: []};
    }
    msgList.value[dateKey].list.push(msgObj);
    sortMessageListByCreateTime(msgList.value[dateKey].list)
    msgList.value = {...msgList.value}

    if (data.msgType === 'attachment' && data.otherContent[0]?.type === 'image') {
      nextTick(() => {
        isScrollingUp.value = false;
        handleScrollBottom();
      });
    } else {
      handleScrollBottom();
    }
  }

  // 监听图片加载完成后滚动到底部
  const handleImageLoad = () => {
    if (isScrollingUp.value) return;
    handleScrollBottom();
  }

  // 预览视频
  const previewVisible = ref(false)
  const previewItem = ref(null)
  const handlePreview = (item) => {
    previewItem.value = {
      type: item.msgType === 'refermsg' ? item.otherContent?.otherContent[0]?.type : item.otherContent[0]?.type,
      path: item.msgType === 'refermsg' ? item.otherContent?.otherContent[0]?.path : item.otherContent[0]?.path
    }
    previewVisible.value = true
  }

  // 滚动到底部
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
    if (chatContainer.value) {
      setScrollTop(getScrollHeight())
    }
  };

  // 隐藏评论
  const hideComments = (item) => {
    ElMessageBox.confirm('确认隐藏该评论？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(async () => {
      try {
        let res;
        sessionStore.detailInfo?.channelType === 'instagram'
            ? res = await hideInspostComment({msgId: item.id})
            : res = await hideFbpostComment({msgId: item.id})

        if (res.status === 0) {
          ElMessage.success('评论已隐藏');
          item.otherContent.isHidden = 1
        }
      } catch (e) {
        console.log(e);
      }
    }).catch(() => {
    });
  }
  // 显示评论
  const showComments = (item) => {
    ElMessageBox.confirm('确认显示该评论？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(async () => {
      try {
        let res;
        sessionStore.detailInfo?.channelType === 'instagram'
            ? res = await showInspostComment({msgId: item.id})
            : res = await showFbpostComment({msgId: item.id})

        if (res.status === 0) {
          ElMessage.success('评论已显示');
          item.otherContent.isHidden = 0
        }
      } catch (e) {
        console.log(e);
      }
    }).catch(() => {
    });
  }

  // 点赞
  const likeComments = async (item) => {
    try {
      const res = await likeFbpostComment({msgId: item.id})
      if (res.status === 0) {
        ElMessage.success('评论已点赞');
        item.otherContent.isLike = 1
      }
    } catch (e) {
      console.log(e);
    }
  }
  // 取消点赞
  const unlikeComments = async (item) => {
    try {
      const res = await unlikeFbpostComment({msgId: item.id})
      if (res.status === 0) {
        ElMessage.success('评论已取消点赞');
        item.otherContent.isLike = 0
      }
    } catch (e) {
      console.log(e);
    }
  }

  // 删除评论
  const delComments = (item) => {
    ElMessageBox.confirm('确认删除该评论？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(async () => {
      try {
        let res;
        sessionStore.detailInfo?.channelType === 'instagram'
            ? res = await deleteInspostComment({msgId: item.id})
            : res = await deleteFbpostComment({msgId: item.id})

        if (res.status === 0) {
          ElMessage.success('评论已删除');
          item.otherContent.isDelete = 1
        }
      } catch (e) {
        console.log(e);
      }
    }).catch(() => {
    });
  }

  // 回复评论
  const replyCommentsVisible = ref(false)
  const replyCommentsObj = ref(null)
  const replyComments = (item) => {
    replyCommentsObj.value = item
    replyCommentsVisible.value = true
  }

  // 查看原帖
  const viewOriginalPost = (item) => {
    window.open(item.otherContent.post.postUrl, '_blank')
  }


  // 翻译消息
  const handleTranslateMsg = async (item) => {
    await translateMessageItem(item, {
      sessionSnapshot: sessionStore.createSessionSnapshot(),
      targetLanguage: getCurrentTargetLanguage(),
      force: true,
    })
  }

  // 未读分割线显示控制
  const showUnreadSeparator = ref(false)
  const lastContactId = ref(null)
  // 计算第一条未读(对方)消息的 id
  const firstUnreadMsgId = computed(() => {
    const dates = Object.keys(msgList.value).sort();
    for (const date of dates) {
      const arr = msgList.value[date]?.list || [];
      for (const m of arr) {
        if (m.messageDirection === 1 && !m.isRead) {
          return m.id;
        }
      }
    }
    return null;
  });

  // 刷新列表
  const refreshList = async ({preserveAnchorMsgId = null, showLoading = true} = {}) => {
    const scrollElement = getScrollElement()
    const containerRect = scrollElement?.getBoundingClientRect?.()
    const anchorElement = preserveAnchorMsgId != null
        ? scrollElement?.querySelector?.(`[data-chat-msg-id="${String(preserveAnchorMsgId)}"]`)
        : null
    const anchorOffsetTop = (containerRect && anchorElement)
        ? anchorElement.getBoundingClientRect().top - containerRect.top
        : null

    pageCurrent.value = 1
    await getChatMsgList(true, {showLoading});

    if (preserveAnchorMsgId == null || anchorOffsetTop == null) {
      return
    }

    const restoreByAnchor = () => {
      const currentScrollElement = getScrollElement()
      const currentContainerRect = currentScrollElement?.getBoundingClientRect?.()
      const currentAnchorElement = currentScrollElement?.querySelector?.(`[data-chat-msg-id="${String(preserveAnchorMsgId)}"]`)

      if (!currentScrollElement || !currentContainerRect || !currentAnchorElement) return

      const currentAnchorOffsetTop = currentAnchorElement.getBoundingClientRect().top - currentContainerRect.top
      const currentScrollTop = currentScrollElement.scrollTop ?? 0
      setScrollTop(currentScrollTop + (currentAnchorOffsetTop - anchorOffsetTop))
    }

    await nextTick()
    restoreByAnchor()
    requestAnimationFrame(() => restoreByAnchor())
  }

  // 修改最后一条消息信息
  const updateLastMsgInfo = () => {
    const dateKeys = Object.keys(msgList.value).sort();
    let lastMsg = null;
    if (dateKeys.length > 0) {
      const lastDate = dateKeys[dateKeys.length - 1];
      const list = msgList.value[lastDate]?.list || [];
      if (list.length > 0) {
        lastMsg = list[list.length - 1];
      }
    }
    emitter.emit(UPDATE_SESSION_LAST_MSG, lastMsg);
    sessionStore.isSend = false;
  }


  // 监听联系人切换
  const handleContactSwitch = debounce(async (newId) => {
    if (!newId) {
      invalidateSessionRequest('chatMessages')
      msgList.value = {}
      pages.value = 0
      pageCurrent.value = 1
      isSwitchingContact.value = false
      return
    }

    const switchSnapshot = sessionStore.createSessionSnapshot()

    if (newId === lastContactId.value) {
      showUnreadSeparator.value = !showUnreadSeparator.value
    } else {
      showUnreadSeparator.value = true
    }
    lastContactId.value = newId

    resetAudio();

    msgList.value = {}
    pageCurrent.value = 1
    isSwitchingContact.value = true
    await getChatMsgList(true)

    if (!sessionStore.isSessionSnapshotCurrent(switchSnapshot)) {
      return
    }

    showUnreadSeparator.value = !!firstUnreadMsgId.value
    handleScrollBottom()
    isSwitchingContact.value = false
    sessionStore.getAllGroupList()
  }, 300)

  watch(() => sessionStore.detailInfo?.id, async (newId) => {
    handleContactSwitch(newId)
  })

  watch(() => sessionStore?.isSend, async (newValue) => {
    if (!newValue) return;
    handleScrollBottom();
  })

  onMounted(async () => {
    // 增量消息
    emitter.on(RECORD_MSG, (data) => {
      if (sessionStore.detailInfo === null || !data) {
        msgList.value = {}
        return
      }

      if (
          data.channelId !== sessionStore.detailInfo.channelId ||
          data.channelUserId !== sessionStore.detailInfo.channelUserId
      ) {
        if (data.messageDirection === 1) {
          playRemindVoice();
        }
        return;
      }

      if (data.messageDirection === 1 && sessionStore.detailInfo?.sinceLastActive >= 24 * 60) {
        sessionStore.detailInfo.sinceLastActive = 0
      }

      if (data.otherContent) {
        data.otherContent = JSON.parse(data.otherContent)
      }

      if (data.msgType === 'revoke') {
        Object.keys(msgList.value).forEach(dateKey => {
          msgList.value[dateKey].list = msgList.value[dateKey].list.map(item => {
            if (item.lineMsgId === data.lineMsgId) {
              item.otherContent = {revoke: 1};
            }
            if (item.msgType === 'refermsg' && item.otherContent?.lineMsgId === data.lineMsgId) {
              item.otherContent.revoke = 1;
            }
            return item;
          });
        });
        showUnreadSeparator.value = false;
        return;
      } else if (data.msgType === 'refermsg') {
        if (data.otherContent?.otherContent) {
          data.otherContent.otherContent = JSON.parse(data.otherContent.otherContent)
        }

        addMessageToList(data, {otherContent: data.otherContent});
        handleScrollBottom();
      } else if (data.msgType === 'attachment' && data.otherContent[0]?.type === 'audio') {
        addMessageToList(data, {otherContent: data.otherContent});
        handleScrollBottom();
      } else {
        addMessageToList(data, {otherContent: data.otherContent});
        handleScrollBottom();
      }

      // 播放提示音 (对方发送的消息)
      if (data.messageDirection === 1) {
        playRemindVoice();
      }

      // 接收增量消息时隐藏未读分割线
      showUnreadSeparator.value = false
    })

    // 好友阅读消息
    emitter.on(FANS_READ, (data) => {
      if (!data) return;
      Object.keys(msgList.value).forEach(dateKey => {
        msgList.value[dateKey].list = msgList.value[dateKey].list.map(item => {
          if (item.channelId === data.channelId && item.channelUserId === data.channelUserId) {
            return {
              ...item,
              isRead: true
            }
          }
          return item
        })
      })
    })

    // 翻译消息
    emitter.on(TRANSLATE, (data) => {
      if (!data) return;
      Object.keys(msgList.value).forEach(dateKey => {
        msgList.value[dateKey].list = msgList.value[dateKey].list.map(item => {
          if (item.id === data.msgId) {
            return {
              ...item,
              translationLoading: false,
              lastTranslation: data.translateText
            }
          }
          return item
        })
      })

      handleScrollBottom()
    })

    // 同步FB消息
    emitter.on(SYNC_FB_MSG, (data) => {
      if (!data) return;

      if (
          data.channelId !== sessionStore.detailInfo?.channelId ||
          data.channelUserId !== sessionStore.detailInfo?.channelUserId
      ) {
        return;
      }

      if (data.otherContent && typeof data.otherContent === 'string') {
        try {
          data.otherContent = JSON.parse(data.otherContent);
        } catch (e) {
          data.otherContent = {};
        }
      }

      const dateKey = dayjs(data.createTime).format('YYYY-MM-DD');
      if (!msgList.value[dateKey]) {
        msgList.value[dateKey] = {list: []};
      }
      const currentDayList = msgList.value[dateKey].list;
      if (!currentDayList.some(item => item.id === data.id)) {
        currentDayList.push(data);
        currentDayList.sort((a, b) => dayjs(a.createTime).valueOf() - dayjs(b.createTime).valueOf());
      }

      emitter.emit(UPDATE_SESSION_LAST_MSG, data);
    })

    // 发送消息中
    emitter.on(SEND_NEW_MSG, (data) => {
      showUnreadSeparator.value = false
      addMessageToList(data, {otherContent: data.otherContent});
      handleScrollBottom();
    })

    // 发送消息成功
    emitter.on(SEND_SUCCESS, async () => {
      showUnreadSeparator.value = false
      pageCurrent.value = 1
      await getChatMsgList(true, {showLoading: false});
      handleScrollBottom();

      updateLastMsgInfo()
    })

    // 发送失败
    emitter.on(SEND_FAIL, async () => {
      await refreshList({showLoading: false})

      updateLastMsgInfo()
    })


    if (sessionStore.detailInfo?.id) {
      await getChatMsgList(true);
      handleScrollBottom();
    }
  })

  onBeforeUnmount(() => {
    emitter.off(RECORD_MSG)
    emitter.off(FANS_READ)
    emitter.off(SYNC_FB_MSG)
    emitter.off(TRANSLATE)
    emitter.off(SEND_SUCCESS)
    emitter.off(SEND_FAIL)
    emitter.off(SEND_NEW_MSG)
  })

  return {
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
  }
}
