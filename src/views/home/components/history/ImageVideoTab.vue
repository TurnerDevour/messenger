<script setup>
import dayjs from "dayjs";
import {Picture as IconPicture, VideoPlay} from "@element-plus/icons-vue";
import {getHistoryPage} from "@/api/fansMsg.js";
import {debounce} from "@/utils/tools.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {staticFileUrl} from "@/utils/config.js";
import PreviewDialog from "@/views/home/dialog/PreviewDialog.vue";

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

const loading = ref(false)
const loadingRequestCount = ref(0)
const isLoadingMore = ref(false)
const pages = ref(0)
const pageCurrent = ref(1)
const pageSize = ref(20)
const scrollbarRef = ref(null)
const mediaGroups = ref({})
const previewVisible = ref(false)
const previewItem = ref(null)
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
    record.otherContent = []
  }

  return record
}

const getGroupTitle = (monthKey) => {
  const currentYear = dayjs().year()
  const targetDate = dayjs(`${monthKey}-01`)

  return targetDate.year() === currentYear
      ? targetDate.format('MM月份')
      : targetDate.format('YYYY年MM月')
}

const getMediaSrc = (path) => {
  if (!path) return ''
  if (path.startsWith('blob:') || path.startsWith('data:') || path.startsWith('http')) {
    return path
  }
  return staticFileUrl + path
}

const flattenMediaRecords = (records) => {
  return records.flatMap((message) => {
    const normalizedRecord = normalizeMessageRecord(message)

    return normalizedRecord.otherContent
        .filter((item) => ['image', 'video'].includes(item?.type) && item?.path)
        .map((item, index) => ({
          id: `${normalizedRecord.id}-${index}`,
          messageId: normalizedRecord.id,
          createTime: normalizedRecord.createTime,
          monthKey: dayjs(normalizedRecord.createTime).format('YYYY-MM'),
          mediaType: item.type,
          mediaPath: item.path,
          mediaName: item.name || (item.type === 'image' ? `图片${normalizedRecord.otherContent.length > 1 ? index + 1 : ''}` : '视频'),
          rawMessage: normalizedRecord,
        }))
  })
}

const groupMediaByMonth = (records) => {
  const grouped = {}

  records.forEach((item) => {
    if (!grouped[item.monthKey]) {
      grouped[item.monthKey] = {
        title: getGroupTitle(item.monthKey),
        list: []
      }
    }

    grouped[item.monthKey].list.push(item)
  })

  return grouped
}

const mergeHistoryGroups = (oldGroups, newGroups) => {
  const merged = {...oldGroups}


  Object.keys(newGroups).forEach((monthKey) => {
    if (merged[monthKey]) {
      merged[monthKey].list = [...merged[monthKey].list, ...newGroups[monthKey].list]
    } else {
      merged[monthKey] = newGroups[monthKey]
    }
  })

  return merged
}

const sortedGroupList = computed(() => {
  return Object.keys(mediaGroups.value)
      .sort((a, b) => b.localeCompare(a))
      .map((monthKey) => ({
        monthKey,
        title: mediaGroups.value[monthKey].title,
        list: mediaGroups.value[monthKey].list,
      }))
})

const setScrollTop = (value = 0) => {
  if (typeof scrollbarRef.value?.setScrollTop === 'function') {
    scrollbarRef.value.setScrollTop(value)
    return
  }

  if (scrollbarRef.value?.wrapRef) {
    scrollbarRef.value.wrapRef.scrollTop = value
  }
}

const getHistoryMediaList = async (isInitialLoad = false) => {
  if (!sessionStore.detailInfo?.channelId || !sessionStore.detailInfo?.channelUserId) {
    mediaGroups.value = {}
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
      subMsgType: ['image', 'video'],
      pageNum: requestPage,
      pageSize: pageSize.value,
    })

    if (currentRequestId !== requestSequence) {
      return
    }

    const records = Array.isArray(res.data?.records) ? res.data.records : []
    const mediaRecords = flattenMediaRecords(records)

    pages.value = res.data?.pages || 0

    if (isInitialLoad) {
      mediaGroups.value = groupMediaByMonth(mediaRecords)
    } else if (mediaRecords.length > 0) {
      mediaGroups.value = mergeHistoryGroups(mediaGroups.value, groupMediaByMonth(mediaRecords))
    }

    if (isInitialLoad && mediaRecords.length === 0) {
      mediaGroups.value = {}
    }

    pageCurrent.value = requestPage + 1
  } catch (e) {
    if (currentRequestId === requestSequence && isInitialLoad) {
      mediaGroups.value = {}
      pages.value = 0
    }
  } finally {
    if (!isInitialLoad) {
      isLoadingMore.value = false
    }

    finishLoading()
  }
}

const scrollToTop = () => {
  nextTick(() => {
    setScrollTop(0)
  })
}

const handleScrollBottom = debounce(async (direction) => {
  if (direction !== 'bottom' || isLoadingMore.value) return
  if (pages.value <= 1 || pageCurrent.value > pages.value) return

  await getHistoryMediaList(false)
}, 100)

const handlePreview = (item) => {
  if (item.mediaType !== 'video') return

  previewItem.value = {
    type: 'video',
    path: item.mediaPath
  }
  previewVisible.value = true
}

const resetState = () => {
  requestSequence += 1
  loadingRequestCount.value = 0
  loading.value = false
  isLoadingMore.value = false
  pages.value = 0
  pageCurrent.value = 1
  mediaGroups.value = {}
  previewVisible.value = false
  previewItem.value = null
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
    await getHistoryMediaList(true)
    loadedDetailId.value = detailId
    scrollToTop()
    return
  }

  await getHistoryMediaList(true)
  loadedDetailId.value = detailId
  scrollToTop()
}, {immediate: true})
</script>

<template>
  <div class="history-image-video-tab flex h-[calc(100vh-120px)] flex-col overflow-hidden">
    <el-scrollbar
        ref="scrollbarRef"
        v-loading="loading"
        class="flex-1"
        @end-reached="handleScrollBottom"
    >
      <div class="px-3 py-2">
        <div v-if="sortedGroupList.length > 0">
          <div v-for="group in sortedGroupList" :key="group.monthKey" class="mb-6 last:mb-0">
            <div class="mb-3 flex justify-start">
              <div class="text-sm font-medium text-[#999999]">
                {{ group.title }}
              </div>
            </div>

            <div class="grid grid-cols-[repeat(auto-fill,_minmax(120px,_1fr))] gap-2">
              <div
                  v-for="item in group.list"
                  :key="item.id"
                  class="rounded-lg border bg-white p-2 transition duration-200 hover:shadow-md"
              >
                <template v-if="item.mediaType === 'image'">
                  <div class="group relative flex items-center justify-center">
                    <el-image
                        :src="getMediaSrc(item.mediaPath)"
                        :preview-src-list="[getMediaSrc(item.mediaPath)]"
                        hide-on-click-modal
                        style="height: 80px; width: 100%;"
                    >
                      <template #error>
                        <div class="flex h-full w-full items-center justify-center">
                          <el-icon :size="50">
                            <IconPicture/>
                          </el-icon>
                        </div>
                      </template>
                    </el-image>
                  </div>
                </template>

                <template v-else>
                  <div class="group relative flex h-20 cursor-pointer items-center justify-center" @click="handlePreview(item)">
                    <video
                        :src="getMediaSrc(item.mediaPath)"
                        :controls="false"
                        disablepictureinpicture
                        style="width: 100%; height: 100%; object-fit: fill"
                        @contextmenu.prevent
                    />
                    <div class="absolute inset-0 flex items-center justify-center bg-black/10">
                      <el-icon :size="36" color="#FFFFFF">
                        <VideoPlay/>
                      </el-icon>
                    </div>
                  </div>
                </template>

                <div class="mt-2 text-center">
                  <div class="w-full truncate text-xs text-[#424242]">{{ item.mediaName }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <template v-else>
          <el-empty description="暂无数据"/>
        </template>
      </div>
    </el-scrollbar>

    <PreviewDialog
        :preview-item="previewItem"
        :preview-visible="previewVisible"
        @update:previewVisible="previewVisible = $event"
    />
  </div>
</template>

<style scoped lang="scss">
.history-image-video-tab :deep(.el-scrollbar__wrap) {
  overflow-x: hidden !important;
}

.history-image-video-tab :deep(.el-scrollbar) {
  height: initial;
  max-height: 100%;
}
</style>
