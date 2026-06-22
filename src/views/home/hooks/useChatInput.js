import {computed, ref, watch} from 'vue'
import {ElMessage} from 'element-plus'
import {addOrUpdateSubAccountApi} from '@/api/tenantAccount.js'
import {sendImageMsg} from '@/api/fansMsg.js'
import emitter from '@/hooks/useEventBus.js'
import {useSpecialUserMode} from '@/hooks/useSpecialUserMode.js'
import {useMassStore} from '@/store/modules/useMassStore.js'
import {useSessionStore} from '@/store/modules/useSessionStore.js'
import {useTenantAccountStore} from '@/store/modules/useTenantAccountStore.js'
import {SEND_FAIL, SEND_NEW_MSG, SEND_SUCCESS} from '@/utils/EventConfig.js'
import {HUMAN_AGENT_TAG_TYPE, ONE_DAY_MINUTES, SEVEN_DAYS_MINUTES} from '@/utils/chatConstants.js'
import {createMessageContent} from '@/utils/createMessage.js'
import {useCustomerDisplayName} from '@/views/home/hooks/useCustomerDisplayName.js'


export function useChatInput() {
  const massStore = useMassStore()
  const sessionStore = useSessionStore()
  const tenantAccountStore = useTenantAccountStore()
  const isSpecialUserMode = useSpecialUserMode(tenantAccountStore)

  const editableRef = ref()
  const displayCustomerName = useCustomerDisplayName(computed(() => sessionStore.detailInfo), '客户')

  const assetsVisible = ref(false)
  const message = ref('')
  const form = ref({
    tagType: ''
  })
  const sendBtnLoading = ref(false)
  const imageList = ref([])
  const selectTemplateVisible = ref(false)
  const sendTemplateVisible = ref(false)
  const sendTemplateRow = ref(null)
  const humanAgentVisible = ref(false)
  const imageTooltipVisible = ref(false)
  const videoTooltipVisible = ref(false)
  const fileTooltipVisible = ref(false)

  let messageContent = null
  const sendQueue = []
  let isProcessing = false

  const isOverSevenDays = computed(() => {
    const sinceLastActive = Number(sessionStore.detailInfo?.sinceLastActive)

    return Number.isFinite(sinceLastActive) && sinceLastActive > SEVEN_DAYS_MINUTES
  })

  const isSessionActionDisabled = computed(() => {
    return !sessionStore.detailInfo?.id ||
        sessionStore.detailInfo?.oauthStatus !== 1 ||
        isOverSevenDays.value
  })

  const isEmojiDisabled = computed(() => {
    return sessionStore.isSend || isSessionActionDisabled.value
  })

  const isHumanAgentTemplateUser = computed(() => {
    return [299, 300].includes(tenantAccountStore.userInfo?.id)
  })

  const canSendNormalMessage = computed(() => {
    const sinceLastActive = Number(sessionStore.detailInfo?.sinceLastActive)

    if (!Number.isFinite(sinceLastActive) || sinceLastActive < 0) return false

    if (isHumanAgentTemplateUser.value) {
      return sinceLastActive <= ONE_DAY_MINUTES
    }

    return sinceLastActive <= SEVEN_DAYS_MINUTES
  })

  const isEditable = computed(() => {
    return !sessionStore.isSend &&
        sessionStore.detailInfo?.id !== null &&
        sessionStore.detailInfo?.oauthStatus === 1
  })

  // 根据会话活跃时间计算当前是否应该使用人工客服标签
  const getCurrentTagType = () => {
    const sinceLastActive = Number(sessionStore.detailInfo?.sinceLastActive)

    return Number.isFinite(sinceLastActive) &&
    sinceLastActive >= ONE_DAY_MINUTES &&
    sinceLastActive <= SEVEN_DAYS_MINUTES ? HUMAN_AGENT_TAG_TYPE : null
  }

  const syncTagType = () => {
    form.value.tagType = getCurrentTagType()
    return form.value.tagType
  }

  const resetInput = () => {
    message.value = ''
    if (editableRef.value) {
      editableRef.value.innerHTML = ''
    }
    imageList.value = []
  }

  const handleSelectEmoji = (emoji) => {
    if (isEmojiDisabled.value) return

    if (document.activeElement !== editableRef.value) {
      editableRef.value.focus()
      document.execCommand('insertHTML', false, emoji.i)
    }
  }

  const handleAssets = () => {
    if (isSessionActionDisabled.value) return

    massStore.massAdd = 'chat'
    assetsVisible.value = true
  }

  const messageInput = (e) => {
    if (e.target.innerHTML === '<br>') e.target.innerHTML = ''

    if (e.target.innerText === '\n') e.target.innerText = ''

    message.value = e.target.innerText
  }

  const processQueue = async () => {
    if (isProcessing || sendQueue.length === 0) return
    isProcessing = true
    const {msgType, msgData} = sendQueue.shift()
    try {
      if (msgType === 'text') {
        const res = await sessionStore.sendMsg(msgData.content, msgData.tagType)
        if (res.status === 0) {
          emitter.emit(SEND_SUCCESS)
        } else {
          emitter.emit(SEND_FAIL)
        }
      } else if (msgType === 'image') {
        const res = await sendImageMsg(msgData.params, msgData.formData)
        if (res.status === 0) {
          emitter.emit(SEND_SUCCESS)
        } else {
          emitter.emit(SEND_FAIL)
        }
      }
    } catch (e) {
      ElMessage.error('发送失败')
    } finally {
      isProcessing = false
      await processQueue()
    }
  }

  const enqueueMessage = (msgType, msgData) => {
    sendQueue.push({msgType, msgData})
    processQueue()
  }

  // 关闭引用消息
  const handleCloseReferMsg = () => {
    const idx = sessionStore.referenceMsgList.findIndex(item => item.channelId === sessionStore.referenceMsg?.channelId && item.channelUserId === sessionStore.referenceMsg?.channelUserId)
    if (idx === -1) return
    sessionStore.referenceMsgList.splice(idx, 1)
    sessionStore.referenceMsgShow = false
    sessionStore["referenceMsg"] = null
  }

  // 发送消息
  const handleSend = async () => {
    const tagType = syncTagType()
    const nodes = Array.from(editableRef.value.childNodes)
    const hasText = message.value.trim().length > 0
    const hasImages = nodes.some(n => n.nodeType === Node.ELEMENT_NODE && n.tagName === 'IMG')

    if (!hasText && !hasImages) {
      ElMessage.error('请输入消息内容')
      return
    }

    let messageVal = message.value.trim()

    message.value = ''
    editableRef.value.innerHTML = ''

    if (hasText) {
      messageContent = createMessageContent({
        tenantAccountStore,
        sessionStore,
        content: `${messageVal.trim()}`,
        msgType: 'text',
        otherContent: null
      })
      emitter.emit(SEND_NEW_MSG, messageContent)
    }

    if (hasImages) {
      const imgNodes = nodes.filter(n => n.nodeType === Node.ELEMENT_NODE && n.tagName === 'IMG')
      const otherContentArr = imgNodes.map(imgNode => ({
        type: 'image',
        path: imgNode.src,
      }))
      messageContent = createMessageContent({
        tenantAccountStore,
        sessionStore,
        content: null,
        msgType: 'attachment',
        otherContent: otherContentArr
      })
      emitter.emit(SEND_NEW_MSG, messageContent)
    }

    sendBtnLoading.value = true
    try {
      if (hasImages) {
        const formData = new FormData()
        nodes.filter(n => n.nodeType === Node.ELEMENT_NODE && n.tagName === 'IMG').forEach(imgNode => {
          const id = imgNode.dataset.id
          const fileItem = imageList.value.find(item => item.id === id)
          if (fileItem) {
            formData.append('files', fileItem.file)
          }
        })
        sessionStore.isSend = true
        enqueueMessage('image', {
          params: {
            channelUserId: sessionStore.detailInfo?.channelUserId,
            channelId: sessionStore.detailInfo?.channelId,
            tagType
          },
          formData
        })
      }
      if (hasText) {
        enqueueMessage('text', {
          content: messageVal,
          tagType
        })
      }
    } catch (e) {
      console.log(e)
      ElMessage.error('发送失败')
    } finally {
      sendBtnLoading.value = false
      resetInput()
      handleCloseReferMsg()
    }
  }

  // 启用/关闭发送翻译
  const handleSendTranslateChange = async (val) => {
    try {
      await addOrUpdateSubAccountApi({
        id: tenantAccountStore.userInfo?.id,
        sendTranslation: val,
      })

      await tenantAccountStore.getUserInfoStorage()

      if (tenantAccountStore.userInfo?.sendTranslation) {
        ElMessage.success('已启用发送自动翻译功能')
      } else {
        ElMessage.info('已关闭发送自动翻译功能')
      }
    } catch (e) {
      await tenantAccountStore.getUserInfoStorage()
    }
  }

  // 启用/关闭接收翻译
  const handleReceiveChange = async (val) => {
    try {
      await addOrUpdateSubAccountApi({
        id: tenantAccountStore.userInfo?.id,
        receiveTranslation: val
      })

      await tenantAccountStore.getUserInfoStorage()

      if (tenantAccountStore.userInfo?.receiveTranslation) {
        ElMessage.success('已启用接收自动翻译功能')
      } else {
        ElMessage.info('已关闭接收自动翻译功能')
      }
    } catch (e) {
      await tenantAccountStore.getUserInfoStorage()
    }
  }

  // 处理粘贴事件
  const handlePaste = (event) => {
    // 会话检查
    if (!(sessionStore.detailInfo?.id && sessionStore.detailInfo?.oauthStatus === 1)) {
      return
    }

    const allowMultiple = !sessionStore.detailInfo?.instagramAccountId

    event.preventDefault()
    // 插入文本
    const text = event.clipboardData.getData('text/plain')
    document.execCommand('insertText', false, text)

    const items = (event.clipboardData || event.originalEvent.clipboardData).items
    const fileItems = Array.from(items).filter(item => item.kind === 'file')

    if (fileItems.length > 0) {
      const allImages = fileItems.every(item => {
        const type = item.type || (item.getAsFile && item.getAsFile().type) || ''
        return type.startsWith('image/')
      })
      if (!allImages) return
    }

    // 不允许多图时，清空旧图并且只取第一张
    if (!allowMultiple) {
      editableRef.value.querySelectorAll('img.inline-image').forEach(img => img.remove())
      imageList.value = []
    }
    const toProcess = allowMultiple ? fileItems : fileItems.slice(0, 1)

    toProcess.forEach(item => {
      const blob = item.getAsFile()
      const reader = new FileReader()
      reader.onloadend = () => {
        const img = document.createElement('img')
        const imgId = `img-${Date.now()}-${Math.floor(Math.random() * 1000)}`
        img.src = reader.result
        img.draggable = false
        img.dataset.id = imgId
        img.classList.add('inline-image', 'max-h-[100px]', 'align-baseline', 'mx-1')
        img.setAttribute('contenteditable', 'true')
        img.setAttribute('tabindex', '0')

        const selection = window.getSelection()
        if (selection.rangeCount > 0) {
          selection.getRangeAt(0).insertNode(img)
          selection.collapseToEnd()
        } else {
          editableRef.value.appendChild(img)
        }

        imageList.value.push({
          id: imgId,
          size: blob.size,
          type: blob.type,
          src: reader.result,
          file: blob
        })
      }
      reader.readAsDataURL(blob)
    })
  }

  // 处理键盘事件
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  // 跳转到 Facebook 后台
  const handleToFacebook = () => {
    const channelId = sessionStore.detailInfo?.channelId
    if (!channelId) {
      ElMessage.error('无效的channelId')
      return
    }

    const facebookUrl = `https://business.facebook.com/latest/inbox/all?asset_id=${channelId}`
    window.open(facebookUrl, '_blank')
  }

  // 选择模板
  const handleSelectTemplate = () => {
    selectTemplateVisible.value = true
  }

  const receiveTemplateRow = (row) => {
    sendTemplateRow.value = row
    sendTemplateVisible.value = true
  }

  // Human agent （人工客服标签按钮）
  const handleHumanAgent = () => {
    humanAgentVisible.value = true
  }

  watch(() => sessionStore.detailInfo?.channelId, (newId) => {
    resetInput()
    syncTagType()

    if (!newId) return
    const idx = sessionStore.referenceMsgList.findIndex(item => {
      return item.channelId === newId
    })
    if (idx === -1) {
      sessionStore.referenceMsgShow = false
      sessionStore["referenceMsg"] = null
      return
    }
    sessionStore['referenceMsg'] = sessionStore.referenceMsgList[idx]
    sessionStore.referenceMsgShow = true
  })

  watch(() => sessionStore.detailInfo?.sinceLastActive, () => {
    syncTagType()
  }, {immediate: true})

  return {
    sessionStore,
    tenantAccountStore,
    isSpecialUserMode,
    editableRef,
    displayCustomerName,
    assetsVisible,
    form,
    isSessionActionDisabled,
    isEmojiDisabled,
    isHumanAgentTemplateUser,
    canSendNormalMessage,
    isEditable,
    sendBtnLoading,
    selectTemplateVisible,
    sendTemplateVisible,
    sendTemplateRow,
    humanAgentVisible,
    imageTooltipVisible,
    videoTooltipVisible,
    fileTooltipVisible,
    handleSelectEmoji,
    handleAssets,
    messageInput,
    handleSend,
    handleCloseReferMsg,
    handleSendTranslateChange,
    handleReceiveChange,
    handlePaste,
    handleKeyDown,
    handleToFacebook,
    handleSelectTemplate,
    receiveTemplateRow,
    handleHumanAgent,
  }
}

