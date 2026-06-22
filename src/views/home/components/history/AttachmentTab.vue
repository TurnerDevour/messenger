<script setup>
import dayjs from "dayjs";
import {Download, Document} from "@element-plus/icons-vue";
import {getHistoryPage} from "@/api/fansMsg.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useCustomerDisplayName} from "@/views/home/hooks/useCustomerDisplayName.js";
import {debounce, formatFileSize, getFileIcon, getFileName, handleDownload} from "@/utils/tools.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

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

const tenantAccountStore = useTenantAccountStore()
const sessionStore = useSessionStore()
const displayCustomerName = useCustomerDisplayName(computed(() => sessionStore.detailInfo), '客户')

const loading = ref(false)
const loadingRequestCount = ref(0)
const isLoadingMore = ref(false)
const pages = ref(0)
const pageCurrent = ref(1)
const pageSize = ref(20)
const scrollbarRef = ref(null)
const attachmentList = ref([])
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

const setScrollTop = (value = 0) => {
  if (typeof scrollbarRef.value?.setScrollTop === 'function') {
    scrollbarRef.value.setScrollTop(value)
    return
  }

  if (scrollbarRef.value?.wrapRef) {
    scrollbarRef.value.wrapRef.scrollTop = value
  }
}

const scrollToTop = () => {
  nextTick(() => {
    setScrollTop(0)
  })
}

const normalizeMessageRecord = (msg) => {
  const record = {...msg}

  if (record.otherContent && typeof record.otherContent === 'string') {
    try {
      record.otherContent = JSON.parse(record.otherContent)
    } catch (e) {
      record.otherContent = []
    }
  }

  if (!Array.isArray(record.otherContent)) {
    record.otherContent = record.otherContent ? [record.otherContent] : []
  }

  return record
}

const getCreatorName = (record) => {
  return record.creatorName
      || (record.messageDirection === 2
          ? tenantAccountStore.userInfo?.employeeName
          : displayCustomerName.value)
}

const normalizeAttachmentItem = (message, fileItem, index) => {
  const fileName = fileItem?.name || getFileName(fileItem?.path || '') || '未命名文件'
  const fileSize = Number(fileItem?.fileSize)

  return {
    id: `${message.id}-${index}`,
    messageId: message.id,
    fileName,
    filePath: fileItem?.path || '',
    fileType: fileItem?.type || 'file',
    fileSize: Number.isFinite(fileSize) ? fileSize : 0,
    creatorName: getCreatorName(message),
    createTime: message.createTime,
    rawMessage: message,
  }
}

const flattenAttachmentRecords = (records) => {
  return records
      .filter(item => item?.msgType === 'attachment')
      .flatMap((message) => {
        const normalizedRecord = normalizeMessageRecord(message)

        return normalizedRecord.otherContent
            .filter((item) => item?.type === 'file' && item?.path)
            .map((item, index) => normalizeAttachmentItem(normalizedRecord, item, index))
      })
}

const getHistoryAttachmentList = async (isInitialLoad = false) => {
  if (!sessionStore.detailInfo?.channelId || !sessionStore.detailInfo?.channelUserId) {
    attachmentList.value = []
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
      subMsgType: ['file'],
      pageNum: requestPage,
      pageSize: pageSize.value,
    })

    if (currentRequestId !== requestSequence) {
      return
    }

    const records = Array.isArray(res.data?.records) ? res.data.records : []
    const attachments = flattenAttachmentRecords(records)

    pages.value = res.data?.pages || 0

    if (isInitialLoad) {
      attachmentList.value = attachments
    } else if (attachments.length > 0) {
      attachmentList.value = [...attachmentList.value, ...attachments]
    }

    if (isInitialLoad && attachments.length === 0) {
      attachmentList.value = []
    }

    pageCurrent.value = requestPage + 1
  } catch (e) {
    if (currentRequestId === requestSequence && isInitialLoad) {
      attachmentList.value = []
      pages.value = 0
    }
  } finally {
    if (!isInitialLoad) {
      isLoadingMore.value = false
    }

    finishLoading()
  }
}

const handleLoadMore = debounce(async (direction) => {
  if (direction !== 'bottom' || isLoadingMore.value) return
  if (pages.value <= 1 || pageCurrent.value > pages.value) return

  await getHistoryAttachmentList(false)
}, 100)

const handleAttachmentDownload = (item) => {
  if (!item?.filePath) return
  handleDownload(item.fileType, item.fileName, item.filePath)
}

const resetState = () => {
  requestSequence += 1
  loadingRequestCount.value = 0
  loading.value = false
  isLoadingMore.value = false
  pages.value = 0
  pageCurrent.value = 1
  attachmentList.value = []
}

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
    await getHistoryAttachmentList(true)
    loadedDetailId.value = detailId
    scrollToTop()
    return
  }

  await getHistoryAttachmentList(true)
  loadedDetailId.value = detailId
  scrollToTop()
}, {immediate: true})
</script>

<template>
  <div class="history-attachment-tab flex h-[calc(100vh-120px)] flex-col overflow-hidden">
    <el-scrollbar
        ref="scrollbarRef"
        v-loading="loading"
        class="flex-1"
        @end-reached="handleLoadMore"
    >
      <div class="px-3 py-2">
        <div v-if="attachmentList.length > 0" class="space-y-3">
          <div
              v-for="item in attachmentList"
              :key="item.id"
              class="flex items-center justify-between gap-3 rounded-lg border border-[#ebeef5] bg-white p-3 transition duration-200 hover:shadow-md"
          >
            <div class="flex min-w-0 flex-1 items-center gap-3">
              <div class="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-[#f5f7fa]">
                <el-image :src="getFileIcon(item.fileName)" style="width: 32px; height: 32px;">
                  <template #error>
                    <el-icon :size="24" color="#909399">
                      <Document/>
                    </el-icon>
                  </template>
                </el-image>
              </div>

              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-medium text-[#303133]">
                  {{ item.fileName }}
                </div>
                <div class="mt-1 text-xs text-[#909399]">
                  创建人：{{ item.creatorName }}
                </div>
                <div class="mt-1 text-xs text-[#909399]">
                  创建时间：{{ dayjs(item.createTime).format('YYYY-MM-DD HH:mm:ss') }}
                </div>
              </div>
            </div>

            <div class="flex flex-shrink-0 flex-col items-end gap-2">
              <el-button link type="primary" @click="handleAttachmentDownload(item)">
                <el-icon class="mr-1">
                  <Download/>
                </el-icon>
                <span>下载</span>
              </el-button>
              <div class="text-xs text-[#909399]">
                {{ formatFileSize(item.fileSize) }}
              </div>
            </div>
          </div>
        </div>

        <template v-else>
          <el-empty description="暂无数据"/>
        </template>
      </div>
    </el-scrollbar>
  </div>
</template>

<style scoped lang="scss">
.history-attachment-tab :deep(.el-scrollbar__wrap) {
  overflow-x: hidden !important;
}

.history-attachment-tab :deep(.el-scrollbar) {
  height: initial;
  max-height: 100%;
}
</style>
