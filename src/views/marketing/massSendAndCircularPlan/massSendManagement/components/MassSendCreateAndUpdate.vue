<script setup>
import dayjs from 'dayjs'
import {useRoute, useRouter} from "vue-router";
import CustomerListDrawer from "@/views/marketing/massSendAndCircularPlan/massSendManagement/drawer/CustomerListDrawer.vue";
import {InfoFilled} from "@element-plus/icons-vue";
import EmojiPackage from "@/components/EmojiPackage/EmojiPackage.vue";
import {staticFileUrl} from "@/utils/config.js";
import {getFileIcon, getTextAfterUnderscore, specialContext} from "@/utils/tools.js";
import {createMassSendTask, getMassSendTaskDetail, updateMassSendTask} from "@/api/massSendTask.js";
import ChatLibraryDrawer from "@/views/marketing/massSendAndCircularPlan/massSendManagement/drawer/ChatLibraryDrawer.vue";
import PhonePreview from "@/components/PhonePreview/PhonePreview.vue";
import {ElMessage} from "element-plus";
import {uploadFileApi} from "@/api/fileUpload.js";
import SelectAssetsDrawer from "@/views/marketing/massSendAndCircularPlan/massSendManagement/drawer/SelectAssetsDrawer.vue";
import SelectTemplateDrawer from "@/views/marketing/massSendAndCircularPlan/massSendManagement/drawer/SelectTemplateDrawer.vue";
import TemplateAuditReview from "@/views/marketing/massSendAndCircularPlan/components/TemplateAuditReview.vue";
import {getPlatformTemplateDetail, syncPlatformTemplate} from "@/api/template.js";

const route = useRoute();
const router = useRouter();
const LIST_REFRESH_FLAG_KEY = 'massTask:list-refresh'

const isEditMode = computed(() => ['massSendingEdit', 'massTaskEdit'].includes(route.name));

const createDefaultForm = () => ({
  taskName: '', // 任务名称
  recipientType: 1, //接收者对象类型：1固定粉丝列表、3条件固定粉丝
  fanQueryCondition: null, // 粉丝查询条件，recipientType为3时必填
  fanQueryLimit: 0, // 粉丝查询数量限制，recipientType为3时必填
  recipientIds: [], // 群发客户，recipientType=1时必填
  contentList: [
    {
      contentType: 'text',
      contentText: '',
      sortOrder: 1
    }
  ], // 发送内容
  messageType: 0, // 消息类型
  scheduledTime: null,// 发送规则
  intervalMin: 1, // 发送间隔最小值
  intervalMax: 3, // 发送间隔最大值
  channelType: null, // 渠道类型
  platformTemplateId: null,
  messageContent: '', // 消息内容
})

const normalizeContentList = (contentList = []) => {
  if (!Array.isArray(contentList) || contentList.length <= 0) {
    return createDefaultForm().contentList
  }

  return contentList.map(item => {
    if (!item) {
      return item
    }

    if (['file', 'audio'].includes(item.contentType)) {
      return {
        ...item,
        name: item.name || item.contentText,
      }
    }

    return {
      name: item.name || getTextAfterUnderscore(item.contentText),
      ...item,
    }
  })
}

const createDefaultDrawerCustomerState = () => ({
  recipientIds: [],
  fanQueryCondition: null,
  fanQueryLimit: 0,
})

const taskNameInputRef = ref()
const isTaskNameEditable = ref(false)
const selectedChannelIds = ref([])
const formRef = ref()
const form = ref(createDefaultForm());
const selectedCustomerList = ref([])
const drawerRecipientIds = ref([])
const drawerFanQueryCondition = ref(null)
const drawerFanQueryLimit = ref(0)

const setDrawerCustomerState = (state = {}) => {
  const nextState = {
    ...createDefaultDrawerCustomerState(),
    ...state,
  }

  drawerRecipientIds.value = nextState.recipientIds
  drawerFanQueryCondition.value = nextState.fanQueryCondition
  drawerFanQueryLimit.value = nextState.fanQueryLimit
}

const resetDrawerCustomerState = () => {
  setDrawerCustomerState()
}

const getDetailDrawerCustomerState = (detailForm = {}) => {
  if (
      detailForm.recipientType === 3 &&
      detailForm.fanQueryCondition &&
      Number(detailForm.fanQueryLimit) !== 0
  ) {
    return {
      fanQueryCondition: {...detailForm.fanQueryCondition},
      fanQueryLimit: Number(detailForm.fanQueryLimit),
    }
  }

  if (detailForm.recipientType === 1 && Array.isArray(detailForm.recipientIds) && detailForm.recipientIds.length > 0) {
    return {
      recipientIds: [...detailForm.recipientIds],
    }
  }

  return createDefaultDrawerCustomerState()
}

// 群发内容校验
const massContentsValidator = (rule, value, callback) => {
  if (form.value.contentList.length <= 0) {
    callback(new Error('请输入群发内容'))
  } else {
    const hasEmptyContent = form.value.contentList.some(item => {
      return item.contentType === 'text' && !item.contentText
    })

    if (hasEmptyContent) {
      callback(new Error('请输入群发内容'))
    } else {
      callback()
    }
  }
}

const sendIntervalValidator = (rule, value, callback) => {
  const intervalMin = Number(form.value.intervalMin)
  const intervalMax = Number(form.value.intervalMax)

  if (!Number.isFinite(intervalMin) || !Number.isFinite(intervalMax)) {
    callback(new Error('请输入发送间隔'))
    return
  }

  if (intervalMin < 1 || intervalMax < 1) {
    callback(new Error('发送间隔必须大于0'))
    return
  }

  if (intervalMax < intervalMin) {
    callback(new Error('最大发送间隔数不能小于最小发送间隔数'))
    return
  }

  callback()
}

const rules = {
  taskName: [
    {required: true, message: '请输入任务名称', trigger: 'blur'},
    {max: 50, message: '任务名称长度不能超过50个字符', trigger: 'blur'},
    {
      validator: (rule, value, callback) => {
        if (/\s/.test(value)) {
          callback(new Error('任务名称不能包含空格'))
        } else {
          callback()
        }
      }, trigger: 'blur'
    }
  ],
  recipientIds: [
    {
      validator: (rule, value, callback) => {
        if (form.value.recipientType === 1 && form.value.recipientIds.length <= 0) {
          callback(new Error('请选择群发客户'));
        } else if (form.value.recipientType === 3 && (!form.value.fanQueryCondition || form.value.fanQueryLimit <= 0)) {
          callback(new Error('请选择群发客户'));
        } else {
          callback();
        }
      }, trigger: 'change'
    }
  ],
  contentList: [
    {required: true, message: '请添加发送内容', trigger: 'change'},
    {validator: massContentsValidator, trigger: 'change'}
  ],
  platformTemplateId: [
    {required: true, message: '请选择模板', trigger: 'change'}
  ],
  messageContent: [
    {required: true, message: '请输入文案主体内容', trigger: 'blur'}
  ],
  sendRule: [
    {required: false, message: '请选择发送规则', trigger: 'change'},
    {
      validator: (rule, value, callback) => {
        if (sendRuleRadio.value === 2 && !form.value.scheduledTime) {
          callback(new Error('请选择发送时间'));
          // 定时发送时间必须大于当前时间
        } else if (dayjs(form.value.scheduledTime).isBefore(dayjs())) {
          callback(new Error('定时发送时间必须大于当前时间'));
        } else {
          callback();
        }
      },
      trigger: 'change'
    }
  ],
  sendInterval: [
    {
      validator: sendIntervalValidator,
      trigger: 'change'
    }
  ]
}

/**
 * 获取模板详情
 * @param id 模板ID
 */
const bodyFooter = ref('')
const bodyHeader = ref('')
const buttonList = ref([])
const graphicTitle = ref('')
const imagePath = ref('')
const templateType = ref(null)
const getTemplateInfo = async (id) => {
  try {
    const res = await getPlatformTemplateDetail(id)
    if (res.status === 0) {
      templateType.value = res.data.templateType
      if (res.data?.componentsJson) {
        const componentsJson = JSON.parse(res.data.componentsJson)
        bodyHeader.value = componentsJson?.bodyHeader
        bodyFooter.value = componentsJson?.bodyFooter
        buttonList.value = componentsJson?.buttons
        graphicTitle.value = componentsJson?.graphicTitle
        imagePath.value = componentsJson?.imagePath
      }
    }
  } catch (e) {
    console.log(e)
  }
}

// 获取任务详情
const getTaskDetail = async () => {
  try {
    const res = await getMassSendTaskDetail({taskId: route.query.taskId})
    if (res.status === 0) {
      const detailData = res.data || {}
      const recipientList = Array.isArray(detailData.recipientList) ? detailData.recipientList : []

      form.value = {
        ...createDefaultForm(),
        ...detailData,
        messageType: detailData.sendMsgType,
        recipientType: detailData.recipientType || 1,
        fanQueryCondition: detailData.fanQueryCondition || null,
        fanQueryLimit: Number(detailData.fanQueryLimit || 0),
        recipientIds: Array.isArray(detailData.recipientIds) ? detailData.recipientIds : [],
        contentList: normalizeContentList(detailData.contentList),
      }

      platformTitle.value = detailData?.platformTemplate?.title || ''
      selectedCustomerList.value = recipientList
      setDrawerCustomerState(getDetailDrawerCustomerState(form.value))
      form.value.scheduledTime = detailData.scheduledTime
      if (form.value.scheduledTime) {
        sendRuleRadio.value = 2
      } else {
        sendRuleRadio.value = 1
      }

      if (form.value.messageType === 1) {
        form.value.messageContent = detailData.contentList?.[0]?.contentText || ''
      }

      if (form.value.recipientType === 3) {
        selectedChannelIds.value = form.value.fanQueryCondition?.channelIds?.length > 0
            ? [...new Set(form.value.fanQueryCondition.channelIds)]
            : [...new Set(recipientList.map(customer => customer.channelId).filter(Boolean))]
        newChannelIds.value = null
        invalidCustomerIds.value = []
      } else {
        selectedChannelIds.value = [...new Set(recipientList.map(customer => customer.channelId).filter(Boolean))];
        newChannelIds.value = recipientList.reduce((acc, item) => {
          if (item.channelId) {
            acc[item.channelId] = (acc[item.channelId] || 0) + 1
          }
          return acc
        }, {})
      }

      if (form.value.platformTemplateId) {
        await getTemplateInfo(form.value.platformTemplateId)
      }
    }
  } catch (e) {
    console.log(e)
  }
}

const selectedSessionIds = computed(() => {
  return selectedCustomerList.value.map(customer => customer?.sessionId)
})

const getSelectedCustomerChannelId = (customer) => {
  return typeof customer === 'object' ? customer?.channelId : customer
}

const reviewPageIds = computed(() => {
  if (form.value.recipientType === 3) {
    const queryChannelIds = form.value.fanQueryCondition?.channelIds || []

    if (queryChannelIds.length > 0) {
      return [...new Set(queryChannelIds.filter(Boolean))]
    }

    if (selectedChannelIds.value.length > 0) {
      return [...new Set(selectedChannelIds.value.filter(Boolean))]
    }
  }

  return [...new Set(selectedCustomerList.value.map(customer => getSelectedCustomerChannelId(customer)).filter(Boolean))]
})
const channelCustomerCountMap = computed(() => {
  return selectedCustomerList.value.reduce((acc, item) => {
    const channelId = getSelectedCustomerChannelId(item)

    if (!channelId) {
      return acc
    }

    acc[channelId] = (acc[channelId] || 0) + 1
    return acc
  }, {})
})
const channelFanCountMap = computed(() => {
  return selectedCustomerList.value.reduce((acc, item) => {
    if (!item || typeof item !== 'object' || !item.channelId) {
      return acc
    }

    const fanCount = Number(item.fanCount)
    if (Number.isFinite(fanCount)) {
      acc[item.channelId] = fanCount
    }

    return acc
  }, {})
})

// 同步模板至主页
const detectionLoading = ref(false)
const detectionStatus = ref(1) // 1-检测中 2-检测结束
const detectionSyncList = ref([])
const autoRemoveUnapproved = ref(true)
const reviewedCustomerTotal = computed(() => {
  return detectionSyncList.value.reduce((total, item) => {
    const customerNum = Number(item?.customerNum)
    return Number.isFinite(customerNum) ? total + customerNum : total
  }, 0)
})
const detectionSync = async () => {
  detectionStatus.value = 1
  detectionSyncList.value = []
  detectionLoading.value = true
  try {
    const res = await syncPlatformTemplate({
      platformTemplateId: form.value.platformTemplateId,
      pageIds: reviewPageIds.value
    })

    if (res.status === 0) {
      detectionSyncList.value = (Array.isArray(res.data) ? res.data : []).map(item => {
        const channelId = item.fbPageId
        const customerNum = form.value.recipientType === 3
            ? (channelFanCountMap.value[channelId] ?? channelCustomerCountMap.value[channelId] ?? 0)
            : (channelCustomerCountMap.value[channelId] ?? 0)

        return {
          ...item,
          customerNum,
        }
      })

      console.log(detectionSyncList.value)
    }
  } catch (e) {
    console.log(e)
  } finally {
    detectionStatus.value = 2
    detectionLoading.value = false
  }
}

// 统计总客户数量
const totalCustomerNum = computed(() => {
  if (form.value.recipientType === 3) {
    return detectionSyncList.value.length > 0 ? reviewedCustomerTotal.value : (form.value.fanQueryLimit || 0)
  }

  return reviewedCustomerTotal.value
})

const handleMessageTypeChange = () => {
  form.value = {
    ...createDefaultForm(),
    taskName: form.value.taskName,
    messageType: form.value.messageType,
    channelType: form.value.channelType,
  }


  platformTitle.value = ''
  bodyFooter.value = ''
  sendRuleRadio.value = 1
  selectedChannelIds.value = []
  selectedCustomerList.value = []
  invalidCustomerIds.value = []
  newChannelIds.value = null
  resetDrawerCustomerState()
  formRef.value.clearValidate()
}

// 处理发送规则变化
const sendRuleRadio = ref(2) // 1-立即发送 2-定时发送
const handleSendRuleChange = (value) => {
  if (value === 1) {
    form.value.scheduledTime = null;
  } else {
    if (!isEditMode.value) {
      form.value.scheduledTime = dayjs().add(5, 'minute').format('YYYY-MM-DD HH:mm:ss')
    }
  }
}

const handleSendIntervalChange = () => {
  formRef.value?.validateField('sendInterval')
}

// 自动生成任务名称
const generateTaskName = () => {
  const timestamp = dayjs().format('YYYYMMDDHHmmss');
  return `群发任务-${timestamp}`;
}

const handleEnableTaskNameEdit = async () => {
  isTaskNameEditable.value = true
  await nextTick()
  taskNameInputRef.value?.focus?.()
}
const handleDisableTaskNameEdit = () => {
  isTaskNameEditable.value = false
}

// 根据 recipientIds 是否为空 决定图标颜色
const hasSelectedCustomerFilter = computed(() => {
  if (form.value.recipientType === 3) {
    return drawerFanQueryLimit.value > 0
  }

  return form.value.recipientIds.length > 0
})
const filterIconColor = computed(() => {
  return hasSelectedCustomerFilter.value ? '#FFFFFF' : '#999999'
})

// 打开筛选客户抽屉
const customerListDrawerVisible = ref(false);
const openFilterCustomerDrawer = () => {
  customerListDrawerVisible.value = true
}
// 处理批量选择的客户列表
const invalidCustomerIds = ref([]);
const newChannelIds = ref(null)
const handleBatchCustomerList = (payload) => {
  console.log(payload)
  const selectionData = Array.isArray(payload)
      ? {
        recipientType: 1,
        customerList: payload,
        fanQueryCondition: null,
        fanQueryLimit: 0,
      }
      : payload
  const customerList = selectionData?.customerList || []
  const recipientType = selectionData?.recipientType || 1
  selectedCustomerList.value = customerList

  const customerChannelIds = Array.isArray(customerList)
      ? customerList.map(item => typeof item === 'object' ? item?.channelId : item).filter(Boolean)
      : []

  if (customerList.length > 0 || (recipientType === 3 && selectionData?.fanQueryLimit > 0)) {
    if (formRef.value) formRef.value.clearValidate('recipientIds');
  }

  if (recipientType === 3) {
    const drawerFanQueryLimit = Number(selectionData?.fanQueryLimit ?? 0)

    form.value.recipientType = 3
    form.value.fanQueryCondition = selectionData?.fanQueryCondition ? {...selectionData.fanQueryCondition} : null
    form.value.fanQueryLimit = drawerFanQueryLimit
    form.value.recipientIds = []
    invalidCustomerIds.value = []
    setDrawerCustomerState({
      fanQueryCondition: selectionData?.fanQueryCondition ? {...selectionData.fanQueryCondition} : null,
      fanQueryLimit: drawerFanQueryLimit,
    })
    selectedChannelIds.value = [...new Set([
      ...customerChannelIds,
      ...(Array.isArray(selectionData?.selectedChannelIds) ? selectionData.selectedChannelIds : []),
    ].filter(Boolean))]

    if (form.value.messageType === 1) {
      const queryChannelIds = form.value.fanQueryCondition?.channelIds || []
      selectedChannelIds.value = queryChannelIds.length > 0
          ? [...new Set(queryChannelIds)]
          : [...new Set(selectedChannelIds.value.filter(Boolean))]
      newChannelIds.value = null
    }
    return
  }

  form.value.recipientType = 1
  form.value.fanQueryCondition = null
  form.value.fanQueryLimit = 0
  selectedChannelIds.value = []
  form.value.recipientIds = validSessionIds.map(customer => customer.sessionId)
  setDrawerCustomerState({
    recipientIds: [...form.value.recipientIds],
  })
  if (form.value.messageType === 1) {
    selectedChannelIds.value = [...new Set(validSessionIds.map(customer => customer.channelId).filter(Boolean))];
    newChannelIds.value = customerList.reduce((acc, item) => {
      if (item.channelId) {
        acc[item.channelId] = (acc[item.channelId] || 0) + 1
      }
      return acc
    }, {})
  }
  invalidCustomerIds.value = customerList.filter(customer => customer?.channelAccountsStatus?.messengerStatus !== 1);
}

const buildMassSendTaskPayload = () => {
  const basePayload = {
    taskName: form.value.taskName,
    contentList: form.value.contentList,
    scheduledTime: form.value.scheduledTime,
    intervalMin: form.value.intervalMin,
    intervalMax: form.value.intervalMax,
    channelType: form.value.channelType,
    sendMsgType: form.value.messageType,
    recipientType: form.value.recipientType,
  }

  if (form.value.recipientType === 3) {
    return {
      ...basePayload,
      fanQueryCondition: form.value.fanQueryCondition,
      fanQueryLimit: form.value.fanQueryLimit,
    }
  }

  return {
    ...basePayload,
    recipientIds: form.value.recipientIds,
    fanQueryCondition: null,
    fanQueryLimit: 0,
  }
}

const getRemainingDetectionChannelIds = () => {
  return detectionSyncList.value
      .map(item => item?.fbPageId)
      .filter(Boolean)
}

const syncFanQueryConditionChannelIds = () => {
  if (form.value.recipientType !== 3 || !form.value.fanQueryCondition || detectionSyncList.value.length <= 0) {
    return
  }

  const channelIds = getRemainingDetectionChannelIds()

  form.value.fanQueryCondition = {
    ...form.value.fanQueryCondition,
    channelIds,
  }
  drawerFanQueryCondition.value = {
    ...form.value.fanQueryCondition,
  }
}


// 选择表情
let emojiVal = ref('')
const handleSelectEmoji = (emoji) => {
  emojiVal.value = emoji.i
}
const handleClickEmoji = (item) => {
  item.contentText += emojiVal.value
}

// 添加文本内容
const handleAddText = () => {
  form.value.contentList.push({
    contentType: 'text',
    contentText: '',
    sortOrder: form.value.contentList.length + 1
  })
}

/*****上传图片******/
// 当超出限制时，执行的钩子函数
const handleImageExceed = () => {
  ElMessage.warning(`只能上传 1 张图片`);
}
// 上传文件改变时的钩子函数
const handleImageUploadChange = async (file) => {
  if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.raw.type)) {
    ElMessage.error('上传图片只能是 JPG、JPEG、PNG 格式!')
    return
  }

  if (file.raw.size > 8 * 1024 * 1024) {
    ElMessage.error('上传图片大小不能超过8MB')
    return
  }

  let res = await uploadFileApi({file: file.raw})
  try {
    form.value.contentList.push({
      contentType: 'image',
      contentText: res.data,
      sortOrder: form.value.contentList.length + 1
    })
  } catch (e) {
    console.log(e)
  }
}

/*****上传视频******/
// 当超出限制时，执行的钩子函数
const handleVideoExceed = () => {
  ElMessage.warning(`只能上传 1 个视频`);
}
// 上传文件改变时的钩子函数
const handleVideoUploadChange = async (file) => {
  // 限制视频格式 mp4
  if (file.raw.type !== 'video/mp4') {
    ElMessage.error('上传视频只能是 MP4 格式!')
    return
  }

  // 限制视频大小为25MB
  if (file.raw.size > 25 * 1024 * 1024) {
    ElMessage.error('上传视频大小不能超过25MB')
    return
  }

  let res = await uploadFileApi({file: file.raw})
  try {
    form.value.contentList.push({
      contentType: 'video',
      contentText: res.data,
      sortOrder: form.value.contentList.length + 1
    })
  } catch (e) {
    console.log(e)
  }
}

/*****上传文件******/
const handleFileExceed = () => {
  ElMessage.warning(`只能上传 1 个文件`);
}
// 上传文件改变时的钩子函数
const handleFileUploadChange = async (file) => {
  // 限制文件大小为25MB
  if (file.raw.size > 25 * 1024 * 1024) {
    ElMessage.error('上传文件大小不能超过25MB')
    return
  }

  let res = await uploadFileApi({file: file.raw})
  try {
    form.value.contentList.push({
      contentType: 'file',
      name: res.data,
      fileSize: file.raw.size,
      contentText: res.data,
      sortOrder: form.value.contentList.length + 1
    })
  } catch (e) {
    console.log(e)
  }
}

const chatLibDrawerVisible = ref(false);
// 从话术库选择内容（24小时内）
const handleChatGroup = () => {
  chatLibDrawerVisible.value = true
}
// 从话术库选择内容（超过24小时）
const handleChatGroupOver24Hour = () => {
  chatLibDrawerVisible.value = true
}

// 消息内容变化，触发校验
const handleContentChange = () => {
  if (form.value.messageContent) {
    form.value.messageContent = specialContext(form.value.messageContent)
  }
  form.value.contentList = [
    {
      contentType: 'text',
      contentText: form.value.messageContent,
      sortOrder: 1
    }
  ]
  formRef.value.validateField('messageContent')
}
const emitSelectSpeech = (speech) => {
  if (form.value.messageType === 0) {
    form.value.contentList.push({
      contentType: 'text',
      contentText: speech.content,
      sortOrder: form.value.contentList.length + 1
    })
  } else {
    form.value.messageContent = speech.content;
    handleContentChange()
  }
}

// 从素材中心选择内容
const assetsDrawerVisible = ref(false);
const handleSelectAssets = () => {
  assetsDrawerVisible.value = true
}
const emitSelectAssets = (assets) => {
  let startOrder = form.value.contentList.length
  assets.forEach(asset => {
    form.value.contentList.push({
      contentType: asset.type,
      contentText: asset.filePath,
      name: asset.filePath,
      sortOrder: startOrder++
    });
  });
}

// 删除群发内容
const handleRemoveMass = (item) => {
  form.value.contentList = form.value.contentList.filter(c => c.sortOrder !== item.sortOrder)
}

// 提交任务（24小时内）
const editLoading = ref(false);
const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      editLoading.value = true;
      try {
        let res;
        if (isEditMode.value) {
          res = await updateMassSendTask({
            taskId: route.query.taskId,
            ...buildMassSendTaskPayload(),
          })
        } else {
          res = await createMassSendTask(buildMassSendTaskPayload())
        }

        if (res.status === 0) {
          ElMessage.success(isEditMode.value ? '修改群发任务成功' : '创建群发任务成功');
          sessionStorage.setItem(LIST_REFRESH_FLAG_KEY, '1')
          resetForm()
          await router.replace({name: 'massTask'});
          router.go(-1);
        }

        editLoading.value = false;
      } catch (e) {
        editLoading.value = false;
        console.log(e)
      }
    }
  });
}

// 下一步按钮
const step = ref(1);
const handleNextStep = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      step.value = 2

      await detectionSync()
    }
  });
}

// 返回按钮
const handleBack = () => {
  resetForm()
  router.replace({name: 'massTask'});
  router.go(-1);
}

// 返回上一步按钮
const handlePrevStep = () => {
  step.value = 1
}

// 显示模板抽屉
const selectTemplateVisible = ref(false)
const handleShowTemplate = () => {
  selectTemplateVisible.value = true
}
const platformTitle = ref('')
const receiveMassSendTemplateData = (row) => {
  getTemplateInfo(row.id)
  platformTitle.value = row.title
  form.value.platformTemplateId = row.id
  formRef.value.validateField('platformTemplateId')
}

const removeUnapprovedHomepage = ({silent = false} = {}) => {
  const removeList = detectionSyncList.value.filter(item => ['REJECTED', 'FAILED', null].includes(item.status))
  const removeIds = removeList.map(item => item.fbPageId)

  if (removeIds.length <= 0) {
    return false
  }

  detectionSyncList.value = detectionSyncList.value.filter(item => !removeIds.includes(item.fbPageId))
  selectedCustomerList.value = selectedCustomerList.value.filter(customer => !removeIds.includes(getSelectedCustomerChannelId(customer)))
  if (form.value.recipientType === 3) {
    if (form.value.fanQueryCondition) {
      form.value.fanQueryCondition = {
        ...form.value.fanQueryCondition,
        channelIds: getRemainingDetectionChannelIds()
      }
      drawerFanQueryCondition.value = {...form.value.fanQueryCondition}
    }
    selectedChannelIds.value = selectedChannelIds.value.filter(id => !removeIds.includes(id))
    const remainingCustomerTotal = detectionSyncList.value.reduce((total, item) => {
      const customerNum = Number(item?.customerNum)
      return Number.isFinite(customerNum) ? total + customerNum : total
    }, 0)
    form.value.fanQueryLimit = remainingCustomerTotal
    drawerFanQueryLimit.value = remainingCustomerTotal
  } else {
    form.value.recipientIds = selectedCustomerList.value.map(customer => customer.sessionId)
    setDrawerCustomerState({
      recipientIds: [...form.value.recipientIds],
    })
  }

  if (!silent) {
    ElMessage.success('移除成功')
  }

  return true
}

// 一键移除不通过的主页
const handleRemoveUnapprovedHomepage = () => {
  removeUnapprovedHomepage()
}

const handleAutoRemoveUnapprovedBeforeSubmit = () => {
  if (!autoRemoveUnapproved.value) {
    return true
  }

  removeUnapprovedHomepage({silent: true})

  if (detectionSyncList.value.length === 0) {
    ElMessage.warning('移除后暂无可提交的主页')
    return false
  }

  return true
}

// 提交任务（超出24小时外）
const taskTemplateLoading = ref(false)
const handleConfirmTask = async () => {
  if (!handleAutoRemoveUnapprovedBeforeSubmit()) {
    return
  }

  syncFanQueryConditionChannelIds()

  taskTemplateLoading.value = true;
  try {
    let res;
    if (isEditMode.value) {
      res = await updateMassSendTask({
        taskId: route.query.taskId,
        ...buildMassSendTaskPayload(),
        platformTemplateId: form.value.platformTemplateId,
      })
    } else {
      res = await createMassSendTask({
        ...buildMassSendTaskPayload(),
        platformTemplateId: form.value.platformTemplateId,
      })
    }

    if (res.status === 0) {
      ElMessage.success(isEditMode.value ? '修改群发任务成功' : '创建群发任务成功');
      sessionStorage.setItem(LIST_REFRESH_FLAG_KEY, '1')
      resetForm()
      await router.replace({name: 'massTask'});
      router.go(-1);
    }

    taskTemplateLoading.value = false;
  } catch (e) {
    taskTemplateLoading.value = false;
    console.log(e)
  }
}
// 提交按钮是否禁用
const isSubmitDisabled = computed(() => {
  return detectionStatus.value === 1 ||
      detectionSyncList.value.length === 0 ||
      taskTemplateLoading.value ||
      detectionSyncList.value.every(item => ['REJECTED', 'FAILED', 'PENDING', null].includes(item.status))
})

// 重置参数
const resetForm = () => {
  step.value = 1
  form.value = createDefaultForm()
  sendRuleRadio.value = 1;
  autoRemoveUnapproved.value = true
  selectedChannelIds.value = []
  selectedCustomerList.value = []
  invalidCustomerIds.value = []
  newChannelIds.value = null
  isTaskNameEditable.value = false
  resetDrawerCustomerState()
  formRef.value.resetFields();
}

onMounted(() => {
  if (route.query?.taskId) {
    getTaskDetail();
    return;
  }
  form.value.channelType = route.query.channelType || 'messenger';
  form.value.taskName = generateTaskName();

  if (sendRuleRadio.value === 2) {
    form.value.scheduledTime = dayjs().add(5, 'minute').format('YYYY-MM-DD HH:mm:ss')
  }

  isTaskNameEditable.value = false
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div class="relative flex min-h-0 flex-col w-full h-[90vh] p-3 overflow-hidden bg-white">
      <div class="flex-1 min-h-0">
        <el-scrollbar v-show="step === 1" class="h-full min-h-0">
          <div class="flex z-0 w-full">
            <div class="flex">
              <el-form class="mb-10" ref="formRef" :model="form" :rules="rules" label-width="130px" label-position="right">
                <!--任务名称-->
                <el-form-item label="任务名称：" prop="taskName">
                  <div class="flex items-center">
                    <el-input
                        ref="taskNameInputRef"
                        style="width: 240px"
                        v-model="form.taskName"
                        placeholder="请输入任务名称"
                        :maxlength="50"
                        :readonly="!isTaskNameEditable"
                        @blur="handleDisableTaskNameEdit"
                    >
                      <template #suffix>
                        <div class="cursor-pointer" @click="handleEnableTaskNameEdit">
                          <svg-icon icon-class="task-edit" size="14" color="currentColor"/>
                        </div>
                      </template>
                    </el-input>

                    <div v-if="route.query?.channelType === 'messenger'" class="flex items-center ml-2">
                      <img class="w-4 h-4 rounded" src="@/assets/images/messenger2.png" alt=""/>
                      <div class="text-xs ml-2">Facebook</div>
                    </div>

                    <div v-else class="flex items-center ml-2">
                      <img class="w-4 h-4 rounded" src="@/assets/images/instagram2.png" alt=""/>
                      <div class="text-xs ml-2">Instagram</div>
                    </div>
                  </div>
                </el-form-item>

                <!--消息类型-->
                <el-form-item label="消息类型：" prop="messageType">
                  <el-radio-group v-model="form.messageType" @change="handleMessageTypeChange">
                    <el-radio :value="0">24小时内活跃</el-radio>
                    <el-radio :value="1">最近沟通时间超出24小时</el-radio>
                  </el-radio-group>
                </el-form-item>

                <!--群发客户-->
                <el-form-item label="群发客户：" prop="recipientIds">
                  <button v-if="hasSelectedCustomerFilter"
                          type="button"
                          class="flex items-center justify-center w-16 h-8 rounded cursor-pointer text-center !rounded-button whitespace-nowrap bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700 transition-all duration-300 ease-in-out shadow-lg"
                          @click="openFilterCustomerDrawer"
                  >
                    <svg-icon :color="filterIconColor" icon-class="filter_fill" size="20px"/>
                    <span class="text-xs ml-1">{{ form.recipientType === 3 ? '已筛选' : '筛选' }}</span>
                  </button>
                  <div v-else
                       type="button"
                       class="flex items-center justify-center w-16 h-8 rounded border cursor-pointer whitespace-nowrap text-[#424242]"
                       @click="openFilterCustomerDrawer"
                  >
                    <svg-icon :color="filterIconColor" icon-class="filter_fill" size="20px"/>
                    <span class="text-xs ml-1">筛选</span>
                  </div>
                  <template v-if="form.recipientType === 1 && form.recipientIds.length > 0">
                    <span class="ml-2 text-xs">已选 {{ selectedSessionIds.length }}人</span>
                    <span v-if="invalidCustomerIds.length > 0" class="text-xs text-[#999999]">（无效{{ invalidCustomerIds.length }}人）</span>
                    <el-tooltip
                        class="box-item"
                        effect="dark"
                        content="无效人数：只因对应的facebook、ins账号被停用或删除，而导致不可发送的人数"
                        placement="right"
                    >
                      <el-icon size="16" color="#999999" class="ml-1 cursor-pointer">
                        <InfoFilled/>
                      </el-icon>
                    </el-tooltip>
                  </template>
                  <template v-else-if="form.recipientType === 3 && drawerFanQueryLimit > 0">
                    <span class="ml-2 text-xs">已筛选 {{ drawerFanQueryLimit }}人</span>
                  </template>
                </el-form-item>

                <!--发送内容-->
                <el-form-item v-if="form.messageType === 0" label="发送内容：" prop="contentList">
                  <div class="flex flex-col w-full">
                    <div class="mb-2" v-for="(item,index) in form.contentList" :key="index">
                      <!--文本-->
                      <template v-if="item.contentType === 'text'">
                        <div class="flex items-end">
                          <div class="border w-[90%] h-full">
                            <div class="border-b h-10 flex items-center">
                              <el-icon :size="22" class="cursor-pointer ml-2">
                                <el-popover
                                    :width="0"
                                    placement="top"
                                    popper-style="padding: 0;"
                                    trigger="click"
                                >
                                  <template #reference>
                                    <svg-icon color="#515151" icon-class="smile" size="22"/>
                                  </template>
                                  <emoji-package @click="handleClickEmoji(item)" @selectEmoji="handleSelectEmoji"/>
                                </el-popover>
                              </el-icon>
                            </div>
                            <div class="">
                              <el-input
                                  autofocus
                                  v-model="item.contentText"
                                  :maxlength="2000"
                                  :rows="5"
                                  resize="none"
                                  show-word-limit
                                  type="textarea"
                              />
                            </div>
                          </div>
                          <div class="flex flex-col ml-2">
                            <el-link underline="never" icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
                          </div>
                        </div>
                      </template>
                      <!--图片-->
                      <template v-if="item.contentType === 'image'">
                        <div class="flex items-end">
                          <div class="">
                            <el-image :src="staticFileUrl + item.contentText" class="w-20" fit="fill">
                              <template #error>
                                <div class="w-12 h-12 rounded-full bg-zinc-300"></div>
                              </template>
                            </el-image>
                          </div>
                          <div class="flex flex-col ml-3">
                            <el-link underline="never" icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
                          </div>
                        </div>
                      </template>
                      <!--视频-->
                      <template v-if="item.contentType === 'video'">
                        <div class="flex items-end">
                          <div class="">
                            <video controls :src="staticFileUrl + item.contentText" class="w-40 object-fill" @contextmenu.prevent/>
                          </div>
                          <div class="flex flex-col ml-3">
                            <el-link underline="never" icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
                          </div>
                        </div>
                      </template>
                      <!--文件-->
                      <template v-if="['file','audio'].includes(item.contentType)">
                        <div class="flex items-end">
                          <div class="flex items-center">
                            <el-image :src="getFileIcon(getTextAfterUnderscore(item.name))" style="width: 44px;"/>
                            <div class="ml-1">
                              <div class="mb-1 break-all line-clamp-1 text-xs text-gray-500">
                                {{ getTextAfterUnderscore(item.name) }}
                              </div>
                            </div>
                          </div>
                          <div class="flex flex-col ml-3">
                            <el-link underline="never" icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
                          </div>
                        </div>
                      </template>
                    </div>

                    <div class="flex gap-2">
                      <el-button plain icon="Plus" color="#5861FE" @click="handleAddText">文本</el-button>
                      <el-upload
                          action="#"
                          ref="upload"
                          :auto-upload="false"
                          :on-change="handleImageUploadChange"
                          :on-exceed="handleImageExceed"
                          :show-file-list="false"
                          :multiple="false"
                          class="h-full flex items-center"
                      >
                        <el-button plain icon="Plus" color="#5861FE">图片</el-button>
                      </el-upload>
                      <el-upload
                          action="#"
                          ref="upload"
                          :auto-upload="false"
                          :on-change="handleVideoUploadChange"
                          :on-exceed="handleVideoExceed"
                          :show-file-list="false"
                          :multiple="false"
                          class="h-full flex items-center"
                      >
                        <el-button plain icon="Plus" color="#5861FE">视频</el-button>
                      </el-upload>
                      <el-upload
                          action="#"
                          ref="upload"
                          :auto-upload="false"
                          :on-change="handleFileUploadChange"
                          :on-exceed="handleFileExceed"
                          :show-file-list="false"
                          :multiple="false"
                          class="h-full flex items-center"
                      >
                        <el-button plain icon="Plus" color="#5861FE">文件</el-button>
                      </el-upload>
                      <el-button plain icon="Plus" color="#5861FE" @click="handleChatGroup">话术库</el-button>
                      <el-button style="margin-left: 0;" plain icon="Plus" color="#5861FE" @click="handleSelectAssets">素材中心</el-button>
                    </div>
                  </div>
                </el-form-item>

                <!--模板-->
                <template v-else-if="form.messageType === 1">
                  <el-form-item label="模板：" prop="platformTemplateId">
                    <el-input
                        v-model="platformTitle"
                        style="width: 240px"
                        placeholder="请选择模板"
                        suffix-icon="ArrowRight"
                        readonly
                        @click="handleShowTemplate"
                    />
                  </el-form-item>

                  <el-form-item prop="messageContent">
                    <div class="border-dashed border rounded p-4 w-128">
                      <div class="flex text-xs">
                        <span class="flex-1">文案主体：</span>
                        <span class="text-primary cursor-pointer" @click="handleChatGroupOver24Hour">从话术库选择</span>
                      </div>
                      <el-input
                          v-model="form.messageContent"
                          style="width: 100%;margin-top: 10px;"
                          :rows="6"
                          :maxlength="1024"
                          show-word-limit
                          resize="none"
                          type="textarea"
                          placeholder="请输入文案主体内容"
                          @input="handleContentChange"
                      />
                      <div class="text-xs text-gray-400 mt-2">注意：FB平台限制，不支持特殊字符“#”、“%”、“$”和表情符号</div>
                    </div>
                  </el-form-item>
                </template>

                <!--发送规则-->
                <el-form-item label="发送规则：" prop="sendRule">
                  <div class="flex items-center space-x-5">
                    <el-radio-group v-model="sendRuleRadio" @change="handleSendRuleChange">
                      <el-radio :value="1" label="立即发送"/>
                      <el-radio :value="2" label="定时发送"/>
                    </el-radio-group>
                    <div v-if="sendRuleRadio === 2" class="flex items-center">
                      <span>时间：</span>
                      <el-date-picker
                          v-model="form.scheduledTime"
                          type="datetime"
                          placeholder="选择发送时间"
                          style="width: 250px;"
                          format="YYYY-MM-DD HH:mm"
                          value-format="YYYY-MM-DD HH:mm:00"
                          time-format="HH:mm"
                      />
                    </div>
                  </div>
                </el-form-item>

                <!--发送间隔-->
                <el-form-item label="发送间隔：" prop="sendInterval">
                  <div class="flex items-center">
                    <span>每个客户间隔</span>
                    <div class="mx-3">
                      <el-input-number
                          v-model="form.intervalMin"
                          :min="1"
                          :max="9999"
                          step-strictly
                          controls-position="right"
                          @change="handleSendIntervalChange"
                      />
                      <span class="mx-3">—</span>
                      <el-input-number
                          v-model="form.intervalMax"
                          :min="3"
                          :max="9999"
                          step-strictly
                          controls-position="right"
                          @change="handleSendIntervalChange"
                      />
                    </div>
                    <span>秒</span>
                  </div>
                </el-form-item>
              </el-form>
              <!--预览-->
              <div v-if="form.messageType === 1" class="ml-32">
                <PhonePreview
                    :templateType="templateType"
                    :message-graphic-title="graphicTitle"
                    :message-image-path="imagePath"
                    :message-header="bodyHeader"
                    :messageContent="form.messageContent"
                    :message-tip="bodyFooter"
                    :message-button-list="buttonList"
                />
              </div>
            </div>
          </div>
        </el-scrollbar>

        <div v-show="step === 2" class="h-full min-h-0 overflow-hidden">
          <TemplateAuditReview
              :detection-status="detectionStatus"
              :loading="detectionLoading"
              :rows="detectionSyncList"
              :total-customer-num="totalCustomerNum"
              v-model:auto-remove-unapproved="autoRemoveUnapproved"
              @remove-unapproved="handleRemoveUnapprovedHomepage"
          />
        </div>
      </div>

      <div class="w-full absolute bottom-0 left-0 bg-white z-20 border-t px-4 py-4">
        <div v-if="form.messageType === 0" class="flex justify-center gap-4">
          <el-button :loading="editLoading" type="primary" @click="handleConfirm">提交任务</el-button>
          <el-button plain @click="handleBack">返回</el-button>
        </div>

        <div v-else class="w-full">
          <div v-if="step === 1" class="flex justify-center gap-4">
            <el-button type="primary" @click="handleNextStep">下一步</el-button>
            <el-button plain @click="handleBack">返回</el-button>
          </div>

          <div v-if="step === 2" class="flex justify-center gap-4">
            <el-button plain @click="handlePrevStep">返回上一步</el-button>
            <el-button type="primary" :disabled="isSubmitDisabled" @click="handleConfirmTask">提交任务</el-button>
          </div>
        </div>
      </div>
    </div>

    <CustomerListDrawer
        :drawer="customerListDrawerVisible"
        :channel-type="form.channelType"
        :recipient-type="form.recipientType"
        :recipient-ids="drawerRecipientIds"
        :fan-query-condition="drawerFanQueryCondition"
        :fan-query-limit="drawerFanQueryLimit"
        @update:customer-list-drawer-visible="customerListDrawerVisible=$event"
        @batch-data-list="handleBatchCustomerList"
    />

    <ChatLibraryDrawer
        :chat-lib-drawer-visible="chatLibDrawerVisible"
        @update:chat-lib-drawer-visible="chatLibDrawerVisible=$event"
        @select-speech="emitSelectSpeech"
    />

    <SelectAssetsDrawer
        :assets-drawer-visible="assetsDrawerVisible"
        @update:assets-drawer-visible="assetsDrawerVisible=$event"
        @select-assets="emitSelectAssets"
    />

    <SelectTemplateDrawer
        :select-template-visible="selectTemplateVisible"
        @update:select-template-visible="selectTemplateVisible=$event"
        @emitMassSendTemplateData="receiveMassSendTemplateData"
    />
  </div>
</template>
