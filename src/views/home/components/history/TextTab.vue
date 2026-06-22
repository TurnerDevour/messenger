<script setup>
import dayjs from "dayjs";
import {getHistoryPage} from "@/api/fansMsg.js";
import {debounce} from "@/utils/tools.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useCustomerDisplayName} from "@/views/home/hooks/useCustomerDisplayName.js";
import MessageSelf from "@/views/chatHistory/components/MessageItem/MessageSelf.vue";
import MessageOther from "@/views/chatHistory/components/MessageItem/MessageOther.vue";

const props = defineProps({
  drawer: {
    type: Boolean,
    default: false
  },
  active: {
    type: Boolean,
    default: false
  }
})

const sessionStore = useSessionStore()
const displayCustomerName = useCustomerDisplayName(computed(() => sessionStore.detailInfo), '客户')

const loading = ref(false)
const loadingRequestCount = ref(0)
const isLoadingMore = ref(false)
const pages = ref(0)
const pageCurrent = ref(1)
const pageSize = ref(20)
const scrollbarRef = ref(null)
const dateRange = ref(null)
const msgList = ref({})

const queryForm = ref({
  keyword: '',
  subMsgType: ['text'],
  createTimeGte: null,
  createTimeLt: null,
})

const loadedDetailId = ref(null)

let requestSequence = 0

const startLoading = () => {
  loadingRequestCount.value += 1
  loading.value = true
}

const finishLoading = () => {
  loadingRequestCount.value = Math.max(loadingRequestCount.value - 1, 0)
  loading.value = loadingRequestCount.value > 0
}

const getScrollWrapRef = () => scrollbarRef.value?.wrapRef ?? null

const setScrollTop = (value = 0) => {
  if (typeof scrollbarRef.value?.setScrollTop === 'function') {
    scrollbarRef.value.setScrollTop(value)
    return
  }

  if (scrollbarRef.value?.wrapRef) {
    scrollbarRef.value.wrapRef.scrollTop = value
  }
}

const historyRowData = computed(() => ({
  avatar: sessionStore.detailInfo?.avatar,
  customerNickname: displayCustomerName.value,
}))

const normalizeKeyword = (keyword) => {
  const value = typeof keyword === 'string' ? keyword.trim() : ''
  if (!value) return ''

  const normalizedValue = value.replace(/^\*+|\*+$/g, '')
  return normalizedValue ? `*${normalizedValue}*` : ''
}

const normalizeMessageRecord = (msg) => {
  const record = {...msg}

  if (record.otherContent && typeof record.otherContent === 'string') {
    try {
      record.otherContent = JSON.parse(record.otherContent)
    } catch (e) {
      record.otherContent = {}
    }
  }

  if (record.otherContent?.isSensitiveHit) {
    record.sensitiveHitList = record.otherContent.sensitiveHit?.map(word => ({word}))
  }

  if (record.otherContent?.isProhibitedHit) {
    record.prohibitedHitList = record.otherContent.prohibitedHit?.map(word => ({word}))
  }

  return record
}

const groupMessagesByDate = (records) => {
  const grouped = {}

  records.forEach((msg) => {
    const dateKey = dayjs(msg.createTime).format('YYYY-MM-DD')
    if (!grouped[dateKey]) {
      grouped[dateKey] = {list: []}
    }
    grouped[dateKey].list.push(msg)
  })

  return grouped
}

const mergeHistoryGroups = (oldGroups, newGroups) => {
  const merged = {...oldGroups}

  Object.keys(newGroups).forEach((dateKey) => {
    if (merged[dateKey]) {
      merged[dateKey].list = [...newGroups[dateKey].list, ...merged[dateKey].list]
    } else {
      merged[dateKey] = newGroups[dateKey]
    }
  })

  return merged
}

const getHistoryTextList = async (isInitialLoad = false) => {
  if (!sessionStore.detailInfo?.channelId || !sessionStore.detailInfo?.channelUserId) {
    msgList.value = {}
    pages.value = 0
    pageCurrent.value = 1
    return
  }

  if (!isInitialLoad && isLoadingMore.value) return

  const currentRequestId = ++requestSequence
  const requestPage = isInitialLoad ? 1 : pageCurrent.value

  if (!isInitialLoad) {
    isLoadingMore.value = true
  }

  startLoading()

  try {
    const res = await getHistoryPage({
      channelId: sessionStore.detailInfo?.channelId,
      channelUserId: sessionStore.detailInfo?.channelUserId,
      keyword: normalizeKeyword(queryForm.value.keyword),
      subMsgType: queryForm.value.subMsgType,
      createTimeGte: queryForm.value.createTimeGte,
      createTimeLt: queryForm.value.createTimeLt,
      pageNum: requestPage,
      pageSize: pageSize.value,
    })

    if (currentRequestId !== requestSequence) {
      return
    }

    const records = Array.isArray(res.data?.records) ? res.data.records : []
    const textRecords = records
        .filter(item => item.msgType === 'text')
        .reverse()
        .map(normalizeMessageRecord)

    pages.value = res.data?.pages || 0

    if (isInitialLoad) {
      msgList.value = groupMessagesByDate(textRecords)
    } else if (textRecords.length > 0) {
      msgList.value = mergeHistoryGroups(msgList.value, groupMessagesByDate(textRecords))
    }

    if (isInitialLoad && textRecords.length === 0) {
      msgList.value = {}
    }

    pageCurrent.value = requestPage + 1
  } catch (e) {
    if (currentRequestId === requestSequence && isInitialLoad) {
      msgList.value = {}
      pages.value = 0
    }
  } finally {
    if (!isInitialLoad) {
      isLoadingMore.value = false
    }
    finishLoading()
  }
}

const handleScrollBottom = () => {
  nextTick(() => {
    const scrollWrapRef = getScrollWrapRef()
    if (scrollWrapRef) {
      setScrollTop(scrollWrapRef.scrollHeight)
    }
  })
}

const handleSearch = async () => {
  pageCurrent.value = 1
  pages.value = 0
  await getHistoryTextList(true)
  handleScrollBottom()
}

const debouncedHandleSearch = debounce(() => {
  handleSearch()
}, 300)

const handleDateChange = async (val) => {
  if (val?.length === 2) {
    queryForm.value.createTimeGte = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.createTimeLt = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
  } else {
    queryForm.value.createTimeGte = null
    queryForm.value.createTimeLt = null
  }

  await handleSearch()
}

const handleScrollTop = debounce(async () => {
  const container = getScrollWrapRef()
  if (!container || isLoadingMore.value) return
  if (pages.value <= 1 || pageCurrent.value > pages.value) return
  if (container.scrollTop !== 0) return

  const previousScrollHeight = container.scrollHeight
  await getHistoryTextList(false)

  await nextTick()
  const currentContainer = getScrollWrapRef()
  const currentScrollHeight = currentContainer?.scrollHeight ?? previousScrollHeight
  setScrollTop(Math.max(currentScrollHeight - previousScrollHeight, 0))
}, 100)

const resetState = () => {
  requestSequence += 1
  loadingRequestCount.value = 0
  loading.value = false
  isLoadingMore.value = false
  pages.value = 0
  pageCurrent.value = 1
  msgList.value = {}
  dateRange.value = null
  queryForm.value.keyword = ''
  queryForm.value.subMsgType = ['text']
  queryForm.value.createTimeGte = null
  queryForm.value.createTimeLt = null
}

watch(() => queryForm.value.keyword, (newVal, oldVal) => {
  if (!props.drawer || !props.active) return
  if (newVal === oldVal) return

  debouncedHandleSearch()
})

watch(() => [props.drawer, props.active, sessionStore.detailInfo?.id], async ([drawerVisible, active, detailId], oldValue) => {
  const prevDrawerVisible = oldValue?.[0]

  if (!drawerVisible) {
    resetState()
    loadedDetailId.value = null
    return
  }

  if (!detailId) {
    resetState()
    loadedDetailId.value = null
    return
  }

  if (!active) {
    return
  }

  if (loadedDetailId.value === detailId && (drawerVisible || prevDrawerVisible)) {
    return
  }

  resetState()

  if (drawerVisible && !prevDrawerVisible) {
    await getHistoryTextList(true)
    loadedDetailId.value = detailId
    handleScrollBottom()
    return
  }

  await getHistoryTextList(true)
  loadedDetailId.value = detailId
  handleScrollBottom()
}, {immediate: true})
</script>

<template>
  <div class="history-text-tab flex h-[calc(100vh-120px)] flex-col overflow-hidden">
    <el-form class="px-3" :model="queryForm" inline @keyup.enter="handleSearch">
      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item style="width: 100%;">
            <el-input
                v-model="queryForm.keyword"
                placeholder="请输入关键词"
                clearable
                @clear="handleSearch"
            />
          </el-form-item>
        </el-col>

        <el-col :span="12">
          <el-form-item style="width: 100%;">
            <el-date-picker
                v-model="dateRange"
                type="daterange"
                start-placeholder="开始时间"
                end-placeholder="结束时间"
                value-format="YYYY-MM-DD"
                @change="handleDateChange"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <el-scrollbar
        ref="scrollbarRef"
        v-loading="loading"
        class="mt-2 flex-1"
        @scroll="handleScrollTop"
    >
      <div class="px-3 py-2">
        <div v-if="Object.keys(msgList).length > 0">
          <template v-for="date in Object.keys(msgList).sort()" :key="date">
            <div class="my-2 flex justify-center">
              <div class="bg-[#f2f2f2] px-2 py-1 text-xs text-[#999999]">
                <span>{{ date }}</span>
              </div>
            </div>

            <template v-for="item in msgList[date].list" :key="item.id">
              <MessageSelf
                  v-if="item.messageDirection === 2"
                  :item="item"
              />

              <MessageOther
                  v-else
                  :item="item"
                  :row-data="historyRowData"
              />
            </template>
          </template>
        </div>

        <template v-else>
          <el-empty description="暂无数据"/>
        </template>
      </div>
    </el-scrollbar>
  </div>
</template>

<style scoped lang="scss">
.history-text-tab :deep(.el-scrollbar__wrap) {
  overflow-x: hidden !important;
}

.history-text-tab :deep(.el-scrollbar) {
  height: initial;
  max-height: 100%;
}

.history-text-tab :deep(pre) {
  white-space: pre-wrap;
  word-wrap: break-word;
  word-break: break-all;
  tab-size: 4;
  font-family: 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', 'Arial', sans-serif;
}
</style>
