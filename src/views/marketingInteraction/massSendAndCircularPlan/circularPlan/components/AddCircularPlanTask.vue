<script setup>
import dayjs from "dayjs";
import {useRoute, useRouter} from "vue-router";
import {InfoFilled, Plus, RemoveFilled} from "@element-plus/icons-vue";
import {staticFileUrl} from "@/utils/config.js";
import {getFileIcon, getTextAfterUnderscore, specialContext} from "@/utils/tools.js";
import EmojiPackage from "@/components/EmojiPackage/EmojiPackage.vue";
import {ElMessage} from "element-plus";
import {uploadFileApi} from "@/api/fileUpload.js";
import {syncPlatformTemplate} from "@/api/template.js";
import SelectTemplateDrawer from "@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/drawer/SelectTemplateDrawer.vue";
import SelectAssetsDrawer from "@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/drawer/SelectAssetsDrawer.vue";
import ChatLibraryDrawer from "@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/drawer/ChatLibraryDrawer.vue";
import TemplateAuditReview from "@/views/marketingInteraction/massSendAndCircularPlan/components/TemplateAuditReview.vue";
import {cycleSendTaskCreate, cycleSendTaskDetail, cycleSendTaskSuccess, cycleSendTaskUpdateContent, cycleSendUpdateRecipients} from "@/api/cycleSendTask.js";
import SelectCustomerDrawer from "@/views/marketingInteraction/massSendAndCircularPlan/circularPlan/drawer/SelectCustomerDrawer.vue";
import {confirmSelection} from "@/api/fans.js";

const route = useRoute();
const router = useRouter();
const UPDATE_CONTENT_MODE = 'updateContent'
const UPDATE_OBJECT_MODE = 'updateObject'
const isUpdateContentMode = computed(() => route.query.mode === UPDATE_CONTENT_MODE)
const isUpdateObjectMode = computed(() => route.query.mode === UPDATE_OBJECT_MODE)
const isEditMode = computed(() => isUpdateContentMode.value || isUpdateObjectMode.value)
const editableFieldPropsInUpdateMode = ['contentList', 'platformTemplateId', 'platformTemplateVariableValue', 'sendInterval']
const editableFieldPropsInUpdateObjectMode = ['recipientIds']

const createDefaultForm = () => ({
  taskName: '',
  channelType: null,
  intervalMin: 1,
  intervalMax: 3,
  platformTemplateId: null,
  platformTemplateVariableValue: '',
  sendTimeHour: 0,
  sendTimeMinute: 0,
  intervalWeek: 1,// 间隔几周发一轮
  dayOfWeek: '', // 每周执行的周期，逗号分隔，如 "1,3,5" 代表周一、周三、周五
  startTime: null,
  endTime: null,
  recipientType: 1, // 接收者对象类型：1固定粉丝、2按条件动态、3条件固定粉丝
  recipientIds: [],
  dynamicCondition: { // 动态条件（recipientType=2时使用）
    channelIds: [],
    owners: [],
    tagIds: [],
    notTagIds: [],
    lastChatTime: null,
    lastChatTimeEnd: null,
    createTime: null,
    createTimeEnd: null,
  },
  fanQueryCondition: null, // 条件固定粉丝（recipientType=3时使用）
  fanQueryLimit: 0, // 条件固定粉丝查询数量（recipientType=3时使用）
  contentList: [
    {
      contentType: 'text',
      contentText: '',
      sortOrder: 1
    }
  ],
  checkDayOfWeek: [], // 已选择的每周执行周期
})

const weekTextMap = {
  1: '周一',
  2: '周二',
  3: '周三',
  4: '周四',
  5: '周五',
  6: '周六',
  7: '周日'
}

const normalizeCheckDayOfWeek = (dayOfWeek) => {
  if (!dayOfWeek) {
    return []
  }

  return String(dayOfWeek)
      .split(',')
      .map(item => Number(item))
      .filter(item => weekTextMap[item])
}

const getWeekLabelByDays = (days = []) => {
  return days.map(item => weekTextMap[item]).join('、')
}

const formatRuleTime = (hour, minute) => {
  const sendTimeHour = Number(hour)
  const sendTimeMinute = Number(minute)

  if (
      Number.isNaN(sendTimeHour) ||
      Number.isNaN(sendTimeMinute) ||
      sendTimeHour < 0 ||
      sendTimeHour > 23 ||
      sendTimeMinute < 0 ||
      sendTimeMinute > 59
  ) {
    return ''
  }

  return `${String(sendTimeHour).padStart(2, '0')}:${String(sendTimeMinute).padStart(2, '0')}`
}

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

    return item
  })
}

const createDefaultDrawerCustomerState = () => ({
  selectedCustomerList: [],
  recipientIds: [],
  fanQueryCondition: null,
  fanQueryLimit: 0,
})

const normalizeRecipientIds = (customerList = []) => {
  if (!Array.isArray(customerList)) {
    return []
  }

  return customerList
      .map(item => item?.sessionId ?? item)
      .filter(item => item !== undefined && item !== null)
}

const setDrawerCustomerState = (state = {}) => {
  const nextState = {
    ...createDefaultDrawerCustomerState(),
    ...state,
  }

  drawerSelectedCustomerList.value = nextState.selectedCustomerList
  drawerRecipientIds.value = nextState.recipientIds
  drawerFanQueryCondition.value = nextState.fanQueryCondition
  drawerFanQueryLimit.value = nextState.fanQueryLimit
}

const resetDrawerCustomerState = () => {
  setDrawerCustomerState()
}

const getDetailDrawerCustomerState = (detailForm = {}) => {
  const defaultState = createDefaultDrawerCustomerState()

  if (detailForm.recipientType === 1) {
    const selectedCustomerList = Array.isArray(detailForm.recipientList) ? detailForm.recipientList : []
    const recipientIds = normalizeRecipientIds(detailForm.recipientIds?.length ? detailForm.recipientIds : selectedCustomerList)

    return {
      ...defaultState,
      selectedCustomerList,
      recipientIds,
    }
  }

  if (
      detailForm.recipientType === 3 &&
      detailForm.fanQueryCondition &&
      Number(detailForm.fanQueryLimit) !== 0
  ) {
    return {
      ...defaultState,
      fanQueryCondition: {...detailForm.fanQueryCondition},
      fanQueryLimit: Number(detailForm.fanQueryLimit),
    }
  }

  return defaultState
}

// 用户选择前N个粉丝，返回实际数量和对应的渠道ID列表
const getSelectionList = async (fanQueryCondition = {}) => {
  try {
    const res = await confirmSelection({
      ...fanQueryCondition,
      selectCount: form.value.fanQueryLimit
    })
    if (res.status === 0) {
      selectedCustomerList.value = res.data.channelIds
    }
  } catch (e) {
    console.log(e)
  }
}


// 获取循环群发任务详情
const getCircularPlanTask = async () => {
  try {
    const res = await cycleSendTaskDetail({taskId: route.query.taskId})
    if (res.status === 0) {
      const detailData = res.data || {}
      const checkDayOfWeek = normalizeCheckDayOfWeek(detailData.dayOfWeek)
      const recipientList = Array.isArray(detailData.recipientList) ? detailData.recipientList : []

      form.value = {
        ...createDefaultForm(),
        ...detailData,
        recipientIds: normalizeRecipientIds(detailData.recipientIds?.length ? detailData.recipientIds : recipientList),
        dynamicCondition: {
          ...createDefaultForm().dynamicCondition,
          ...(detailData.dynamicCondition || {})
        },
        contentList: normalizeContentList(detailData.contentList),
        checkDayOfWeek,
      }

      const drawerCustomerState = getDetailDrawerCustomerState(form.value)

      platformTitle.value = detailData.platformTemplateName || ''
      selectedCustomerList.value = recipientList
      setDrawerCustomerState(drawerCustomerState)
      ruleTime.value = formatRuleTime(form.value.sendTimeHour, form.value.sendTimeMinute)
      weekLabel.value = getWeekLabelByDays(checkDayOfWeek)

      if (form.value.recipientType === 3 && detailData?.fanQueryCondition) {
        await getSelectionList(detailData.fanQueryCondition)
      }

      await getExpectedExecutionTime()

    }
  } catch (e) {
    console.log(e)
  }
}

const taskNameInputRef = ref()
const isTaskNameEditable = ref(false)
const step = ref(1)
const timeZone = ref(1)
const ruleTime = ref('')
const formRef = ref();
const form = ref(createDefaultForm());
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
// 开始日期校验
const startTimeValidator = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请选择开始日期'))
    return
  }

  const startDate = dayjs(value)
  const today = dayjs().startOf('day')
  const maxStartDate = today.add(1, 'month')

  if (startDate.isBefore(today, 'day') || startDate.isAfter(maxStartDate, 'day')) {
    callback(new Error('开始日期必须在今天起往后1个月内'))
    return
  }

  callback()
}
// 结束日期校验
const endTimeValidator = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请选择结束日期'))
    return
  }

  if (!form.value.startTime) {
    callback()
    return
  }

  const startDate = dayjs(form.value.startTime)
  const endDate = dayjs(value)

  if (!endDate.isAfter(startDate, 'day')) {
    callback(new Error('结束日期必须大于开始日期'))
    return
  }

  if (endDate.isAfter(startDate.add(6, 'month'), 'day')) {
    callback(new Error('结束日期减开始日期的时间跨度不能大于半年'))
    return
  }

  callback()
}
// 发送间隔校验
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

const handleSendIntervalChange = () => {
  formRef.value?.validateField('sendInterval')
}
// 禁用开始日期
const disabledStartDate = (date) => {
  const currentDate = dayjs(date).startOf('day')
  const today = dayjs().startOf('day')
  const maxStartDate = today.add(1, 'month')

  return currentDate.isBefore(today, 'day') || currentDate.isAfter(maxStartDate, 'day')
}
// 禁用结束日期
const disabledEndDate = (date) => {
  if (!form.value.startTime) {
    return false
  }

  const currentDate = dayjs(date).startOf('day')
  const startDate = dayjs(form.value.startTime).startOf('day')
  const maxEndDate = startDate.add(6, 'month')

  return !currentDate.isAfter(startDate, 'day') || currentDate.isAfter(maxEndDate, 'day')
}
// 循环规则时间校验
const circularRuleValidator = (rule, value, callback) => {
  if (!form.value.intervalWeek) {
    callback(new Error('请选择循环频率'))
    return
  }

  if (!ruleTime.value) {
    callback(new Error('请选择循环规则时间'))
    return
  }

  const [hour, minute] = String(ruleTime.value).split(':')
  const sendTimeHour = Number.parseInt(hour, 10)
  const sendTimeMinute = Number.parseInt(minute, 10)

  if (Number.isNaN(sendTimeHour) || sendTimeHour < 0 || sendTimeHour > 23) {
    callback(new Error('请选择循环规则时间'))
    return
  }

  if (Number.isNaN(sendTimeMinute) || sendTimeMinute < 0 || sendTimeMinute > 59) {
    callback(new Error('请选择循环规则时间'))
    return
  }

  callback()
}
// 每周执行的周期校验
const dayOfWeekValidator = (rule, value, callback) => {
  if (form.value.checkDayOfWeek.length <= 0) {
    callback(new Error('请选择每周执行的周期'))
    return
  }

  callback()
}

const rules = ref({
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
      required: true,
      validator: (rule, value, callback) => {
        if (form.value.recipientType === 1 && form.value.recipientIds.length <= 0) {
          callback(new Error('请选择群发客户'));
        } else if (form.value.recipientType === 2 && form.value.dynamicCondition.channelIds.length <= 0) {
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
  platformTemplateVariableValue: [
    {required: true, message: '请输入文案主体内容', trigger: 'blur'}
  ],
  sendInterval: [
    {required: true, validator: sendIntervalValidator, trigger: 'change'}
  ],
  circularRule: [
    {required: true, validator: circularRuleValidator, trigger: 'change'}
  ],
  dayOfWeek: [
    {required: true, validator: dayOfWeekValidator, trigger: 'change'}
  ],
  startTime: [
    {required: true, validator: startTimeValidator, trigger: 'change'}
  ],
  endTime: [
    {required: true, validator: endTimeValidator, trigger: 'change'}
  ]
})

// 获取预计循环任务执行时间
const expectedExecutionTimeList = ref([])
const expectedExecutionTimeError = ref('')
const EMPTY_EXPECTED_EXECUTION_TIME_ERROR = '指定时间段内，没有满足条件的发送时间，请重新调整。'
const clearExpectedExecutionTimeError = () => {
  expectedExecutionTimeError.value = ''
}
const showExpectedExecutionFieldError = async (prop) => {
  expectedExecutionTimeList.value = []
  clearExpectedExecutionTimeError()

  if (!formRef.value) {
    return
  }

  try {
    await formRef.value.validateField(prop)
  } catch (e) {
    console.log(e)
  }
}

const startDateTime = ref('')
const endDateTime = ref('')
const executionTimeLoading = ref(false)
const getExpectedExecutionTime = async () => {
  clearExpectedExecutionTimeError()

  if (!form.value.intervalWeek) {
    await showExpectedExecutionFieldError('circularRule')
    return
  }

  if (!form.value.dayOfWeek) {
    await showExpectedExecutionFieldError('dayOfWeek')
    return
  }

  if (!ruleTime.value) {
    await showExpectedExecutionFieldError('circularRule')
    return
  }

  if (!form.value.startTime) {
    await showExpectedExecutionFieldError('startTime')
    return
  }

  if (!form.value.endTime) {
    await showExpectedExecutionFieldError('endTime')
    return
  }

  const [hour, minute] = String(ruleTime.value).split(':')
  const sendTimeHour = Number.parseInt(hour, 10)
  const sendTimeMinute = Number.parseInt(minute, 10)

  if (Number.isNaN(sendTimeHour) || sendTimeHour < 0 || sendTimeHour > 23) {
    await showExpectedExecutionFieldError('circularRule')
    return
  }

  if (Number.isNaN(sendTimeMinute) || sendTimeMinute < 0 || sendTimeMinute > 59) {
    await showExpectedExecutionFieldError('circularRule')
    return
  }

  startDateTime.value = dayjs(form.value.startTime)
      .hour(sendTimeHour)
      .minute(sendTimeMinute)
      .second(0)
      .format('YYYY-MM-DD HH:mm:ss')

  endDateTime.value = dayjs(form.value.endTime)
      .hour(sendTimeHour)
      .minute(sendTimeMinute)
      .second(0)
      .format('YYYY-MM-DD HH:mm:ss')

  executionTimeLoading.value = true
  try {
    const res = await cycleSendTaskSuccess({
      startTime: startDateTime.value,
      endTime: endDateTime.value,
      intervalWeek: form.value.intervalWeek,
      dayOfWeek: form.value.dayOfWeek,
      sendTimeHour: form.value.sendTimeHour,
      sendTimeMinute: form.value.sendTimeMinute
    })
    if (res.status === 0) {
      expectedExecutionTimeList.value = Array.isArray(res.data) ? res.data : []

      if (expectedExecutionTimeList.value.length === 0) {
        expectedExecutionTimeError.value = EMPTY_EXPECTED_EXECUTION_TIME_ERROR
      }
    } else {
      expectedExecutionTimeList.value = []
      clearExpectedExecutionTimeError()
    }
  } catch (e) {
    console.log(e)
    expectedExecutionTimeList.value = []
    clearExpectedExecutionTimeError()
  } finally {
    executionTimeLoading.value = false
  }
}

// 自动生成任务名称
const generateTaskName = () => {
  const timestamp = dayjs().format('YYYYMMDDHHmmss');
  return `循环计划-${timestamp}`;
}
const handleEnableTaskNameEdit = async () => {
  if (isEditMode.value) {
    return
  }

  isTaskNameEditable.value = true
  await nextTick()
  taskNameInputRef.value?.focus?.()
}
const handleDisableTaskNameEdit = () => {
  isTaskNameEditable.value = false
}

// 处理循环规则时间变化
const handleRuleTime = (time) => {
  clearExpectedExecutionTimeError()

  if (!time) {
    form.value.sendTimeHour = 0
    form.value.sendTimeMinute = 0
    formRef.value?.validateField('circularRule')
    getExpectedExecutionTime()
    return
  }

  const [hour, minute] = String(time).split(':')
  const sendTimeHour = Number.parseInt(hour, 10)
  const sendTimeMinute = Number.parseInt(minute, 10)

  if (Number.isNaN(sendTimeHour) || Number.isNaN(sendTimeMinute)) {
    form.value.sendTimeHour = 0
    form.value.sendTimeMinute = 0
    formRef.value?.validateField('circularRule')
    getExpectedExecutionTime()
    return
  }

  form.value.sendTimeHour = sendTimeHour
  form.value.sendTimeMinute = sendTimeMinute
  formRef.value?.validateField('circularRule')
  getExpectedExecutionTime()
}

// 间隔几周发一轮
const weekLabelMap = ref({
  1: '每周',
  2: '每两周',
  3: '每三周',
  4: '每四周'
})
const handleIntervalWeekChange = (val) => {
  clearExpectedExecutionTimeError()

  if (!weekLabelMap.value?.[val]) {
    expectedExecutionTimeList.value = []
    return
  }

  formRef.value?.validateField('circularRule')
  getExpectedExecutionTime()
}

// 每周执行的周期变化
const weekLabel = ref('')
const circularRulePreviewText = computed(() => {
  const intervalLabel = weekLabelMap.value?.[form.value.intervalWeek]

  if (!intervalLabel || !weekLabel.value || !ruleTime.value) {
    return ''
  }

  return `${intervalLabel}的[${weekLabel.value}] ${ruleTime.value} 循环发送`
})
const reviewResultDescription = computed(() => {
  if (isUpdateContentMode.value) {
    return '审核结果已出，可点击【保存修改】完成更新；若需调整内容，可点击【返回上一步】'
  }

  if (isUpdateObjectMode.value) {
    return '审核结果已出，可移除不通过主页后继续点击【保存修改】；若需调整群发客户，可点击【返回上一步】'
  }

  return '审核结果已出，可移除不通过主页后继续点击【提交任务】；若需切换模版，可点击【返回上一步】'
})

const handleDayOfWeekChange = (value) => {
  clearExpectedExecutionTimeError()

  const selectedDays = [...value]
      .map(item => Number(item))
      .filter(item => weekTextMap[item])
      .sort((a, b) => a - b)

  form.value.dayOfWeek = selectedDays.join(',')
  weekLabel.value = getWeekLabelByDays(selectedDays)

  formRef.value?.validateField('dayOfWeek')
  getExpectedExecutionTime()
}

// 群发客户按钮图标颜色
const hasSelectedCustomerFilter = computed(() => {
  if (form.value.recipientType === 2) {
    return form.value.dynamicCondition.channelIds.length > 0
  }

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
  if (isUpdateContentMode.value) {
    return
  }

  customerListDrawerVisible.value = true
}
// 回调批量选择群发客户
const selectedCustomerList = ref([])
const drawerSelectedCustomerList = ref([])
const drawerRecipientIds = ref([])
const drawerFanQueryCondition = ref(null)
const drawerFanQueryLimit = ref(0)
const invalidCustomerIds = ref([]);

// 模版审核
const detectionLoading = ref(false)
const detectionStatus = ref(1) // 1-检测中 2-检测结束
const detectionSyncList = ref([])
const autoRemoveUnapproved = ref(true)
const reviewRecipientsChanged = ref(false)
const reviewPageIds = computed(() => {
  if (form.value.recipientType === 2) {
    return [...new Set((form.value.dynamicCondition.channelIds || []).filter(Boolean))]
  }

  if (form.value.recipientType === 3) {
    if (form.value.fanQueryCondition?.channelId) {
      return [form.value.fanQueryCondition.channelId]
    }

    return selectedCustomerList.value
        .map((item) => item.channelId)
        .filter(Boolean)
  }

  return selectedCustomerList.value
      .filter((item) => item.channelId)
      .filter(Boolean)
})

const channelFanCountMap = computed(() => {
  return selectedCustomerList.value.reduce((acc, item) => {
    if (!item?.channelId) {
      return acc
    }

    const fanCount = Number(item.fanCount)
    if (Number.isFinite(fanCount)) {
      acc[item.channelId] = fanCount
    }

    return acc
  }, {})
})
const reviewedCustomerTotal = computed(() => {
  return detectionSyncList.value.reduce((total, item) => {
    const customerNum = Number(item?.customerNum)
    return Number.isFinite(customerNum) ? total + customerNum : total
  }, 0)
})
const totalCustomerNum = computed(() => {
  if (form.value.recipientType === 2) {
    return '按条件动态计算'
  }

  if (form.value.recipientType === 3) {
    return detectionSyncList.value.length > 0 ? reviewedCustomerTotal.value : (form.value.fanQueryLimit || 0)
  }

  return reviewedCustomerTotal.value
})
const detectionSync = async () => {
  detectionStatus.value = 1
  detectionSyncList.value = []
  detectionLoading.value = true
  reviewRecipientsChanged.value = false

  try {
    const res = await syncPlatformTemplate({
      platformTemplateId: form.value.platformTemplateId,
      pageIds: reviewPageIds.value
    })

    if (res.status === 0) {
      detectionSyncList.value = res.data.map(item => {
        const customerNum = channelFanCountMap.value[item.fbPageId]

        return {
          ...item,
          customerNum: form.value.recipientType === 2 ? '按条件动态群发' : customerNum
        }
      })
    }
  } catch (e) {
    console.log(e)
  } finally {
    detectionStatus.value = 2
    detectionLoading.value = false
  }
}
const removeUnapprovedHomepage = ({silent = false} = {}) => {
  const removeIds = detectionSyncList.value
      .filter(item => ['REJECTED', 'FAILED', null].includes(item.status))
      .map(item => item.fbPageId)

  if (removeIds.length <= 0) {
    return false
  }

  detectionSyncList.value = detectionSyncList.value.filter(item => !removeIds.includes(item.fbPageId))
  reviewRecipientsChanged.value = true

  if (form.value.recipientType === 2) {
    form.value.dynamicCondition.channelIds = form.value.dynamicCondition.channelIds.filter(id => !removeIds.includes(id))
  } else if (form.value.recipientType === 3) {
    if (form.value.fanQueryCondition?.channelId && removeIds.includes(form.value.fanQueryCondition.channelId)) {
      form.value.fanQueryCondition = {
        ...form.value.fanQueryCondition,
        channelId: null,
      }
    }
    selectedCustomerList.value = selectedCustomerList.value.filter(customer => !removeIds.includes(customer.channelId))
    const remainingCustomerTotal = detectionSyncList.value.reduce((total, item) => {
      const customerNum = Number(item?.customerNum)
      return Number.isFinite(customerNum) ? total + customerNum : total
    }, 0)
    form.value.fanQueryLimit = remainingCustomerTotal
    setDrawerCustomerState({
      selectedCustomerList: selectedCustomerList.value,
      fanQueryCondition: form.value.fanQueryCondition ? {...form.value.fanQueryCondition} : null,
      fanQueryLimit: remainingCustomerTotal,
    })
  } else {
    selectedCustomerList.value = selectedCustomerList.value.filter(customer => !removeIds.includes(customer.channelId))
    form.value.recipientIds = normalizeRecipientIds(selectedCustomerList.value)
    setDrawerCustomerState({
      selectedCustomerList: selectedCustomerList.value,
      recipientIds: [...form.value.recipientIds],
    })
  }

  if (!silent) {
    ElMessage.success('移除成功')
  }

  return true
}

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

const syncRecipientsWhenNeededForUpdateContentMode = async () => {
  if (!isUpdateContentMode.value || !reviewRecipientsChanged.value) {
    return true
  }

  const res = await cycleSendUpdateRecipients(buildUpdateRecipientsPayload())
  if (res.status !== 0) {
    return false
  }

  reviewRecipientsChanged.value = false
  return true
}
const isSubmitDisabled = computed(() => {
  return detectionStatus.value === 1 ||
      detectionSyncList.value.length === 0 ||
      submitLoading.value ||
      detectionSyncList.value.every(item => ['REJECTED', 'FAILED', 'PENDING', null].includes(item.status))
})

const handleBatchCustomerList = (payload) => {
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
  const recipientIds = normalizeRecipientIds(customerList)
  selectedCustomerList.value = customerList

  if (customerList.length > 0) {
    if (formRef.value) formRef.value.clearValidate('recipientIds');
  }

  if (recipientType === 3 && selectionData?.fanQueryLimit > 0) {
    if (formRef.value) formRef.value.clearValidate('recipientIds');
  }

  if (recipientType === 3) {
    form.value.recipientType = 3
    form.value.fanQueryCondition = selectionData?.fanQueryCondition ? {...selectionData.fanQueryCondition} : null
    form.value.fanQueryLimit = Number(selectionData?.fanQueryLimit || 0)
    form.value.recipientIds = []
    setDrawerCustomerState({
      selectedCustomerList: customerList,
      fanQueryCondition: selectionData?.fanQueryCondition ? {...selectionData.fanQueryCondition} : null,
      fanQueryLimit: form.value.fanQueryLimit,
    })
    form.value.dynamicCondition = {...createDefaultForm().dynamicCondition}
    invalidCustomerIds.value = []
    return
  }

  setDrawerCustomerState({
    selectedCustomerList: customerList,
    recipientIds: [...recipientIds],
  })

  form.value.recipientType = 1
  form.value.recipientIds = recipientIds
  form.value.fanQueryCondition = null
  form.value.fanQueryLimit = 0
  form.value.dynamicCondition = {...createDefaultForm().dynamicCondition}
}
const handleDynamicCondition = (condition) => {
  if (condition.channelIds?.length > 0 && formRef.value) {
    formRef.value.clearValidate('recipientIds');
  }

  form.value.dynamicCondition = {
    ...createDefaultForm().dynamicCondition,
    ...(condition || {}),
    channelIds: Array.isArray(condition?.channelIds) ? [...condition.channelIds] : [],
    owners: Array.isArray(condition?.owners) ? [...condition.owners] : [],
    tagIds: Array.isArray(condition?.tagIds) ? [...condition.tagIds] : [],
    notTagIds: Array.isArray(condition?.notTagIds) ? [...condition.notTagIds] : [],
  }
  form.value.recipientIds = []
  form.value.recipientType = 2
  form.value.fanQueryCondition = null
  form.value.fanQueryLimit = 0
  selectedCustomerList.value = []
  resetDrawerCustomerState()
  invalidCustomerIds.value = []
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
    formRef.value.validateField('contentList')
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

    formRef.value.validateField('contentList')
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

    formRef.value.validateField('contentList')
  } catch (e) {
    console.log(e)
  }
}

const chatLibDrawerVisible = ref(false);
// 从话术库选择内容
const selectChatLibValue = ref(null);
const handleChatGroup = (val) => {
  selectChatLibValue.value = val;
  chatLibDrawerVisible.value = true
}
const emitSelectSpeech = (speech) => {
  if (selectChatLibValue.value === 1) {
    form.value.contentList.push({
      contentType: 'text',
      contentText: speech.content,
      sortOrder: form.value.contentList.length + 1
    })

    formRef.value.validateField('contentList')
  } else {
    form.value.platformTemplateVariableValue = speech.content;
    formRef.value.validateField('platformTemplateVariableValue')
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

  formRef.value.validateField('contentList')
}

// 删除群发内容
const handleRemoveMass = (item) => {
  form.value.contentList = form.value.contentList.filter(c => c.sortOrder !== item.sortOrder)
}

// 消息内容变化，触发校验
const handleContentChange = () => {
  if (form.value.platformTemplateVariableValue) {
    form.value.platformTemplateVariableValue = specialContext(form.value.platformTemplateVariableValue)
  }
  formRef.value.validateField('platformTemplateVariableValue')
}

const validateSpecifiedFields = async (fields = []) => {
  if (!formRef.value) {
    return true
  }

  try {
    for (const field of fields) {
      await formRef.value.validateField(field)
    }

    return true
  } catch (e) {
    return false
  }
}

const syncFanQueryConditionChannelIds = () => {
  if (form.value.recipientType !== 3 || !form.value.fanQueryCondition) {
    return
  }

  form.value.fanQueryCondition = {
    ...form.value.fanQueryCondition,
    channelIds: detectionSyncList.value
        .map(item => item?.fbPageId)
        .filter(Boolean)
  }
}

const buildUpdateContentPayload = () => ({
  taskId: parseInt(route.query.taskId),
  contentList: form.value.contentList,
  platformTemplateId: form.value.platformTemplateId,
  platformTemplateVariableValue: form.value.platformTemplateVariableValue,
  intervalMin: form.value.intervalMin,
  intervalMax: form.value.intervalMax,
})

const buildUpdateRecipientsPayload = () => ({
  taskId: parseInt(route.query.taskId),
  recipientType: form.value.recipientType,
  recipientIds: form.value.recipientType === 1 ? [...form.value.recipientIds] : [],
  dynamicCondition: form.value.recipientType === 2
      ? {...(form.value.dynamicCondition || {}), channelIds: [...(form.value.dynamicCondition?.channelIds || [])]}
      : null,
  fanQueryCondition: form.value.recipientType === 3 && form.value.fanQueryCondition
      ? {...form.value.fanQueryCondition}
      : null,
  fanQueryLimit: form.value.recipientType === 3 ? Number(form.value.fanQueryLimit || 0) : 0,
})

// 显示模板抽屉
const selectTemplateVisible = ref(false)
const handleShowTemplate = () => {
  selectTemplateVisible.value = true
}
const platformTitle = ref('')
const receiveMassSendTemplateData = (row) => {
  platformTitle.value = row.title
  form.value.platformTemplateId = row.id
  formRef.value.validateField('platformTemplateId')
}

const handleStartDateChange = () => {
  clearExpectedExecutionTimeError()
  formRef.value?.validateField('startTime')

  if (form.value.endTime) {
    formRef.value?.validateField('endTime')
  }

  getExpectedExecutionTime()
}

const handleEndDateChange = () => {
  clearExpectedExecutionTimeError()

  if (form.value.endTime && !form.value.startTime) {
    formRef.value?.validateField('startTime')
    formRef.value?.clearValidate('endTime')
    getExpectedExecutionTime()
    return
  }

  if (!form.value.endTime) {
    if (!form.value.startTime) {
      formRef.value?.clearValidate('startTime')
    }
    getExpectedExecutionTime()
    return
  }

  formRef.value?.validateField('endTime')

  getExpectedExecutionTime()
}

const submitLoading = ref(false)
const LIST_REFRESH_FLAG_KEY = 'massSending:circularPlan-refresh'
const buildCircularPlanRouteQuery = () => ({
  tab: 'circularPlan',
  refresh: `${Date.now()}`
})
const handleConfirm = async () => {
  if (isUpdateObjectMode.value) {
    const valid = await validateSpecifiedFields(editableFieldPropsInUpdateObjectMode)
    if (!valid) {
      return
    }

    if (!handleAutoRemoveUnapprovedBeforeSubmit()) {
      return
    }

    syncFanQueryConditionChannelIds()

    submitLoading.value = true
    try {
      const res = await cycleSendUpdateRecipients(buildUpdateRecipientsPayload())
      if (res.status === 0) {
        ElMessage.success('循环任务群发对象修改成功');
        sessionStorage.setItem(LIST_REFRESH_FLAG_KEY, '1')
        restForm()
        await router.replace({name: 'massSending', query: buildCircularPlanRouteQuery()});
      }
    } catch (e) {
      console.log(e)
    } finally {
      submitLoading.value = false
    }
    return
  }

  if (isUpdateContentMode.value) {
    const valid = await validateSpecifiedFields(editableFieldPropsInUpdateMode)
    if (!valid) {
      return
    }

    if (!handleAutoRemoveUnapprovedBeforeSubmit()) {
      return
    }

    submitLoading.value = true
    try {
      const recipientRes = await syncRecipientsWhenNeededForUpdateContentMode()
      if (!recipientRes) {
        return
      }

      const res = await cycleSendTaskUpdateContent(buildUpdateContentPayload())
      if (res.status === 0) {
        ElMessage.success('循环任务话术修改成功');
        sessionStorage.setItem(LIST_REFRESH_FLAG_KEY, '1')
        restForm()
        await router.replace({name: 'massSending', query: buildCircularPlanRouteQuery()});
      }
    } catch (e) {
      console.log(e)
    } finally {
      submitLoading.value = false
    }
    return
  }

  formRef.value.validate(async (valid) => {
    if (valid) {
      if (!handleAutoRemoveUnapprovedBeforeSubmit()) {
        return
      }

      syncFanQueryConditionChannelIds()


      if (expectedExecutionTimeError.value) {
        return
      }

      submitLoading.value = true
      try {
        const {checkDayOfWeek, startTime, endTime, ...params} = form.value
        const res = await cycleSendTaskCreate({
          startTime: startDateTime.value,
          endTime: endDateTime.value,
          ...params
        })
        if (res.status === 0) {
          ElMessage.success('创建循环任务成功');
          sessionStorage.setItem(LIST_REFRESH_FLAG_KEY, '1')
          restForm()
          await router.replace({name: 'massSending', query: buildCircularPlanRouteQuery()});
        }
      } catch (e) {
        console.log(e)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

const restForm = () => {
  form.value = {
    ...createDefaultForm(),
    channelType: '',
    startTime: '',
    endTime: '',
  }
  startDateTime.value = ''
  endDateTime.value = ''
  clearExpectedExecutionTimeError()
  expectedExecutionTimeList.value = []
  timeZone.value = 1
  ruleTime.value = ''
  weekLabel.value = ''
  platformTitle.value = ''
  selectChatLibValue.value = null
  selectedCustomerList.value = []
  resetDrawerCustomerState()
  invalidCustomerIds.value = []
  detectionLoading.value = false
  detectionStatus.value = 1
  detectionSyncList.value = []
  autoRemoveUnapproved.value = true
  reviewRecipientsChanged.value = false
  isTaskNameEditable.value = false
  formRef.value.resetFields();
}

const handleBack = () => {
  restForm()
  router.replace({name: 'massSending', query: buildCircularPlanRouteQuery()});
}

// 下一步
const handleNextStep = async () => {
  if (isUpdateObjectMode.value) {
    const valid = await validateSpecifiedFields(editableFieldPropsInUpdateObjectMode)
    if (!valid) {
      return
    }

    step.value = 2
    await detectionSync()
    return
  }

  if (isUpdateContentMode.value) {
    const valid = await validateSpecifiedFields(editableFieldPropsInUpdateMode)
    if (!valid) {
      return
    }

    step.value = 2
    await detectionSync()
    return
  }

  formRef.value.validate(async (valid) => {
    if (valid) {
      await getExpectedExecutionTime()

      if (expectedExecutionTimeError.value) {
        return
      }

      step.value = 2
      await detectionSync()
    }
  })
}

// 上一步
const handlePrevStep = () => {
  step.value = 1
}

onMounted(() => {
  isTaskNameEditable.value = false

  if (route.query?.taskId) {
    getCircularPlanTask();
    return;
  }

  form.value.channelType = route.query.channelType || 'messenger';
  form.value.taskName = generateTaskName();
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div class="relative flex min-h-0 flex-col w-full h-[90vh] p-3 overflow-hidden bg-white">
      <div class="flex-1 min-h-0">
        <el-scrollbar v-show="step === 1" class="h-full min-h-0">
          <div>
            <el-form class="mb-20" ref="formRef" :model="form" :rules="rules" label-width="130px" label-position="right">
              <!--任务名称-->
              <el-form-item label="任务名称：" prop="taskName">
                <div class="flex items-center">
                  <el-input
                      ref="taskNameInputRef"
                      style="width: 240px"
                      v-model="form.taskName"
                      placeholder="请输入任务名称"
                      :maxlength="50"
                      :readonly="isEditMode || !isTaskNameEditable"
                      @blur="handleDisableTaskNameEdit"
                  >
                    <template v-if="!isEditMode" #suffix>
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

              <!--群发客户-->
              <el-form-item label="群发客户：" prop="recipientIds">
                <button v-if="hasSelectedCustomerFilter"
                        type="button"
                        class="flex items-center justify-center min-w-20 h-8 rounded text-center !rounded-button whitespace-nowrap bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700 transition-all duration-300 ease-in-out shadow-lg"
                        :class="{'opacity-50 cursor-not-allowed hover:from-blue-500 hover:to-indigo-600': isUpdateContentMode}"
                        :disabled="isUpdateContentMode"
                        @click="openFilterCustomerDrawer"
                >
                  <svg-icon :color="filterIconColor" icon-class="filter_fill" size="20px"/>
                  <span class="text-xs ml-1">{{ form.recipientType === 1 ? '筛选' : '已筛选' }}</span>
                </button>
                <div v-else
                     type="button"
                     class="flex items-center justify-center min-w-20 h-8 rounded border whitespace-nowrap text-[#424242]"
                     :class="{'opacity-50 cursor-not-allowed pointer-events-none': isUpdateContentMode}"
                     @click="openFilterCustomerDrawer"
                >
                  <svg-icon :color="filterIconColor" icon-class="filter_fill" size="20px"/>
                  <span class="text-xs ml-1">筛选</span>
                </div>
                <template v-if="form.recipientType === 1 && form.recipientIds.length > 0">
                  <span class="ml-2 text-xs">已选 {{ form.recipientIds.length }}人</span>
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
                <template v-else-if="form.recipientType === 2 && form.dynamicCondition.channelIds.length > 0">
                  <span class="ml-2 text-xs text-[#999999]">按条件动态群发</span>
                </template>
                <template v-else-if="form.recipientType === 3 && drawerFanQueryLimit > 0">
                  <span class="ml-2 text-xs">已筛选 {{ drawerFanQueryLimit }}人</span>
                </template>
              </el-form-item>

              <!--发送内容-->
              <el-form-item label="发送内容：" prop="contentList">
                <div class="flex flex-col w-full">
                  <div class="mb-2" v-for="(item,index) in form.contentList" :key="index">
                    <!--文本-->
                    <template v-if="item.contentType === 'text'">
                      <div class="flex items-end">
                        <div class="border w-[50%] h-full">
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
                                :disabled="isUpdateObjectMode"
                                :maxlength="2000"
                                :rows="5"
                                resize="none"
                                show-word-limit
                                type="textarea"
                            />
                          </div>
                        </div>
                        <div class="flex flex-col ml-2">
                          <el-link underline="never" :disabled="isUpdateObjectMode" :icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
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
                          <el-link underline="never" :disabled="isUpdateObjectMode" :icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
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
                          <el-link underline="never" :disabled="isUpdateObjectMode" :icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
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
                          <el-link underline="never" :disabled="isUpdateObjectMode" :icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
                        </div>
                      </div>
                    </template>
                  </div>

                  <div class="flex gap-2">
                    <el-button plain :icon="Plus" color="#5861FE" :disabled="isUpdateObjectMode" @click="handleAddText">文本</el-button>
                    <el-upload
                        action="#"
                        ref="upload"
                        :auto-upload="false"
                        :disabled="isUpdateObjectMode"
                        :on-change="handleImageUploadChange"
                        :on-exceed="handleImageExceed"
                        :show-file-list="false"
                        :multiple="false"
                        class="h-full flex items-center"
                    >
                      <el-button plain :icon="Plus" :disabled="isUpdateObjectMode" color="#5861FE">图片</el-button>
                    </el-upload>
                    <el-upload
                        action="#"
                        ref="upload"
                        :auto-upload="false"
                        :disabled="isUpdateObjectMode"
                        :on-change="handleVideoUploadChange"
                        :on-exceed="handleVideoExceed"
                        :show-file-list="false"
                        :multiple="false"
                        class="h-full flex items-center"
                    >
                      <el-button plain :icon="Plus" :disabled="isUpdateObjectMode" color="#5861FE">视频</el-button>
                    </el-upload>
                    <el-upload
                        action="#"
                        ref="upload"
                        :auto-upload="false"
                        :disabled="isUpdateObjectMode"
                        :on-change="handleFileUploadChange"
                        :on-exceed="handleFileExceed"
                        :show-file-list="false"
                        :multiple="false"
                        class="h-full flex items-center"
                    >
                      <el-button plain :icon="Plus" :disabled="isUpdateObjectMode" color="#5861FE">文件</el-button>
                    </el-upload>
                    <el-button plain :icon="Plus" color="#5861FE" :disabled="isUpdateObjectMode" @click="handleChatGroup(1)">话术库</el-button>
                    <el-button style="margin-left: 0;" plain :icon="Plus" color="#5861FE" :disabled="isUpdateObjectMode" @click="handleSelectAssets">素材中心</el-button>
                  </div>
                </div>
              </el-form-item>

              <!--模板-->
              <div class="">
                <el-form-item label="备用文案：" prop="platformTemplateId">
                  <el-input
                      v-model="platformTitle"
                      style="width: 240px"
                      placeholder="请选择模板"
                      suffix-icon="ArrowRight"
                      readonly
                      :disabled="isUpdateObjectMode"
                      @click="handleShowTemplate"
                  />
                </el-form-item>

                <el-form-item prop="platformTemplateVariableValue">
                  <div class="border-dashed border rounded p-4 w-[50%]">
                    <div class="flex text-xs">
                      <span class="flex-1">文案主体：</span>
                      <span class="text-primary" :class="{'cursor-pointer': !isUpdateObjectMode, 'opacity-50 cursor-not-allowed': isUpdateObjectMode}" @click="!isUpdateObjectMode && handleChatGroup(2)">从话术库选择</span>
                    </div>
                    <el-input
                        v-model="form.platformTemplateVariableValue"
                        style="width: 100%;margin-top: 10px;"
                        :disabled="isUpdateObjectMode"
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
              </div>

              <!--发送间隔-->
              <el-form-item label="发送间隔：" prop="sendInterval">
                <div class="flex items-center">
                  <span>每个客户间隔</span>
                  <div class="mx-3">
                    <el-input-number
                        v-model="form.intervalMin"
                        :disabled="isUpdateObjectMode"
                        :min="1"
                        :max="9999"
                        step-strictly
                        controls-position="right"
                        @change="handleSendIntervalChange"
                    />
                    <span class="mx-3">—</span>
                    <el-input-number
                        v-model="form.intervalMax"
                        :disabled="isUpdateObjectMode"
                        :min="3"
                        :max="9999"
                        step-strictly
                        controls-position="right"
                        @change="handleSendIntervalChange"
                    />
                  </div>
                  <span>秒</span>
                  <span class="text-gray-400">（多个帐号将同时并行发送）</span>
                </div>
              </el-form-item>

              <!--循环规则-->
              <el-form-item label="循环规则：" required>
                <div class="flex flex-col">
                  <el-row :gutter="24" style="margin-bottom: 10px">
                    <el-col :span="12">
                      <el-form-item prop="circularRule">
                        <div class="space-x-2">
                          <el-select v-model="form.intervalWeek" placeholder="请选择" style="width: 100px" :disabled="isEditMode" @change="handleIntervalWeekChange">
                            <el-option label="每周" :value="1"/>
                            <el-option label="每两周" :value="2"/>
                            <el-option label="每三周" :value="3"/>
                            <el-option label="每四周" :value="4"/>
                          </el-select>

                          <el-time-picker
                              v-model="ruleTime"
                              format="HH:mm"
                              value-format="HH:mm"
                              placeholder="请选择"
                              style="width: 120px"
                              :disabled="isEditMode"
                              @change="handleRuleTime"
                          />
                          <span>执行</span>
                        </div>
                      </el-form-item>
                    </el-col>

                    <el-col :span="12">
                      <el-form-item label="时区：" required>
                        <el-select v-model="timeZone" disabled placeholder="请选择" style="width: 260px">
                          <el-option label="亚洲/上海(GMT+08:00)" :value="1"/>
                        </el-select>
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <!--每周执行的周期-->
                  <el-form-item prop="dayOfWeek">
                    <el-checkbox-group v-model="form.checkDayOfWeek" @change="handleDayOfWeekChange">
                      <el-checkbox :value="1" name="week" :disabled="isEditMode">周一</el-checkbox>
                      <el-checkbox :value="2" name="week" :disabled="isEditMode">周二</el-checkbox>
                      <el-checkbox :value="3" name="week" :disabled="isEditMode">周三</el-checkbox>
                      <el-checkbox :value="4" name="week" :disabled="isEditMode">周四</el-checkbox>
                      <el-checkbox :value="5" name="week" :disabled="isEditMode">周五</el-checkbox>
                      <el-checkbox :value="6" name="week" :disabled="isEditMode">周六</el-checkbox>
                      <el-checkbox :value="7" name="week" :disabled="isEditMode">周日</el-checkbox>
                    </el-checkbox-group>
                  </el-form-item>
                </div>
              </el-form-item>

              <!--开始日期/结束日期-->
              <div>
                <el-row :gutter="24">
                  <el-col :span="6">
                    <el-form-item label="开始日期：" prop="startTime">
                      <el-date-picker
                          v-model="form.startTime"
                          type="date"
                          value-format="YYYY-MM-DD"
                          placeholder="请选择"
                          :disabled="isEditMode"
                          :disabled-date="disabledStartDate"
                          @change="handleStartDateChange"
                      />
                    </el-form-item>
                  </el-col>
                  <el-col :span="6">
                    <el-form-item label="结束日期：" prop="endTime">
                      <el-date-picker
                          v-model="form.endTime"
                          type="date"
                          value-format="YYYY-MM-DD"
                          placeholder="请选择"
                          :disabled="isEditMode"
                          :disabled-date="disabledEndDate"
                          @change="handleEndDateChange"
                      />
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-form-item v-if="expectedExecutionTimeError" :error="expectedExecutionTimeError">
                  <div></div>
                </el-form-item>
                <el-form-item>
                  <div v-if="circularRulePreviewText" class="w-[50%] max-h-32 overflow-auto bg-gray-100 p-3 rounded-md">
                    <div class="text-xs text-gray-500">{{ circularRulePreviewText }}</div>
                    <template v-for="(etime, index) in expectedExecutionTimeList.slice(0, 3)" :key="index">
                      <div class="text-xs text-gray-500 mt-1">
                        第{{ index + 1 }}次推送时间：{{ etime }}（亚洲/上海时间）
                      </div>
                    </template>
                    <div v-if="expectedExecutionTimeList.length > 3" class="text-xs text-gray-500 mt-1">
                      以此类推......
                    </div>
                  </div>
                </el-form-item>
              </div>
            </el-form>
          </div>
        </el-scrollbar>

        <div v-show="step === 2" class="h-full min-h-0 overflow-hidden">
          <!--审核页面-->
          <TemplateAuditReview
              :detection-status="detectionStatus"
              :loading="detectionLoading"
              :rows="detectionSyncList"
              :total-customer-num="totalCustomerNum"
              :selectedCustomerList="selectedCustomerList"
              :result-description="reviewResultDescription"
              :show-remove-action="true"
              v-model:auto-remove-unapproved="autoRemoveUnapproved"
              @remove-unapproved="handleRemoveUnapprovedHomepage"
          />
        </div>
      </div>

      <div class="w-full absolute bottom-0 left-0 bg-white z-20 border-t px-4 py-4">
        <div class="flex justify-center gap-4">
          <template v-if="step === 1">
            <el-button :loading="submitLoading" color="#5861FE" @click="handleNextStep">下一步</el-button>
            <el-button plain color="#5861FE" @click="handleBack">返回</el-button>
          </template>
          <template v-else-if="step === 2">
            <el-button plain color="#5861FE" @click="handlePrevStep">返回上一步</el-button>
            <el-button :loading="submitLoading" :disabled="isSubmitDisabled" color="#5861FE" @click="handleConfirm">{{ isEditMode ? '保存修改' : '提交任务' }}</el-button>
          </template>
        </div>
      </div>
    </div>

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

    <SelectCustomerDrawer
        :select-customer-visible="customerListDrawerVisible"
        :selected-customer-list="drawerSelectedCustomerList"
        :recipient-ids="drawerRecipientIds"
        :recipient-type="form.recipientType"
        :dynamic-condition="form.dynamicCondition"
        :fan-query-condition="drawerFanQueryCondition"
        :fan-query-limit="drawerFanQueryLimit"
        @update:select-customer-visible="customerListDrawerVisible=$event"
        @emitBatchCustomerList="handleBatchCustomerList"
        @dynamicCondition="handleDynamicCondition"
    />
  </div>
</template>

<style scoped lang="scss">
@use "@/assets/scss/custom-theme";
</style>
