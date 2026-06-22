<script setup>
import {Loading} from '@element-plus/icons-vue'
import SessionContactItem from '@/views/home/components/contact/SessionContactItem.vue'
import UnifiedLoadingState from '@/components/UnifiedLoadingState/index.vue'

const props = defineProps({
  sessions: {
    type: Array,
    default: () => [],
  },
  detailId: {
    type: [String, Number],
    default: null,
  },
  batchOperationVisible: {
    type: Boolean,
    default: false,
  },
  isSessionChecked: {
    type: Function,
    default: () => false,
  },
  height: {
    type: Number,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  loadingMore: {
    type: Boolean,
    default: false,
  },
  hasMore: {
    type: Boolean,
    default: false,
  },
  isEnglish: {
    type: Boolean,
    default: false,
  },
  spacerHeight: {
    type: Number,
    default: 30,
  },
})

const emit = defineEmits(['contact', 'open-menu', 'session-check-change', 'scroll-end'])

const scrollbarRef = ref()
const BOTTOM_TRIGGER_DISTANCE = 24
const lastTriggeredScrollHeight = ref(0)
const hasReachedBottom = ref(false)
let wrapScrollListener = null
let attachedWrapRef = null

const handleContactSelect = (item) => {
  emit('contact', item)
}

const handleContextMenu = (item, event) => {
  emit('open-menu', item, event)
}

const handleSessionCheckChange = (sessionId, checked) => {
  emit('session-check-change', sessionId, checked)
}

const getWrapRef = () => scrollbarRef.value?.wrapRef

const handleEndReached = (direction) => {
  if ((direction || 'bottom') === 'bottom') {
    hasReachedBottom.value = true
  }

  if ((direction || 'bottom') === 'bottom' && (!props.hasMore || props.loading || props.loadingMore)) {
    return
  }

  if ((direction || 'bottom') === 'bottom') {
    lastTriggeredScrollHeight.value = getWrapRef()?.scrollHeight ?? lastTriggeredScrollHeight.value
  }

  emit('scroll-end', direction || 'bottom')
}

const isNearBottom = (wrapRef) => {
  if (!wrapRef) return false

  return wrapRef.scrollHeight - wrapRef.clientHeight - wrapRef.scrollTop <= BOTTOM_TRIGGER_DISTANCE
}

const emitScrollEndIfNeeded = ({force = false} = {}) => {
  const wrapRef = getWrapRef()
  if (!wrapRef || props.loading || props.loadingMore || !props.hasMore || !isNearBottom(wrapRef)) {
    return
  }

  if (!force && lastTriggeredScrollHeight.value === wrapRef.scrollHeight) {
    return
  }

  lastTriggeredScrollHeight.value = wrapRef.scrollHeight
  emit('scroll-end', 'bottom')
}

const handleScrollbarScroll = () => {
  const wrapRef = getWrapRef()
  if (!wrapRef) return

  if (!isNearBottom(wrapRef)) {
    lastTriggeredScrollHeight.value = 0
    return
  }

  hasReachedBottom.value = true

  emitScrollEndIfNeeded()
}

const cleanupWrapScrollListener = () => {
  if (attachedWrapRef && wrapScrollListener) {
    attachedWrapRef.removeEventListener('scroll', wrapScrollListener)
  }

  attachedWrapRef = null
  wrapScrollListener = null
}

const syncWrapScrollListener = async () => {
  await nextTick()

  const wrapRef = getWrapRef()
  if (!wrapRef) {
    return
  }

  cleanupWrapScrollListener()

  wrapScrollListener = () => {
    handleScrollbarScroll()
  }
  wrapRef.addEventListener('scroll', wrapScrollListener, {passive: true})
  attachedWrapRef = wrapRef
}

const footerText = computed(() => {
  if (props.loading && !props.loadingMore) {
    return ''
  }

  if (props.loadingMore) {
    return props.isEnglish ? 'Loading' : '加载中'
  }

  if (!props.hasMore && hasReachedBottom.value) {
    return props.isEnglish ? 'No more' : '没有更多了'
  }

  return ''
})

const emptyText = computed(() => props.isEnglish ? 'No data' : '暂无数据')

onMounted(() => {
  syncWrapScrollListener()
})

onBeforeUnmount(() => {
  cleanupWrapScrollListener()
})

const getScrollTop = () => scrollbarRef.value?.wrapRef?.scrollTop ?? 0
const setScrollTop = (value) => {
  if (typeof scrollbarRef.value?.setScrollTop === 'function') {
    scrollbarRef.value.setScrollTop(value)
    return
  }

  if (scrollbarRef.value?.wrapRef) {
    scrollbarRef.value.wrapRef.scrollTop = value
  }
}

defineExpose({
  getScrollTop,
  setScrollTop,
})

watch(() => [props.sessions.length, props.height], async () => {
  await syncWrapScrollListener()
  await nextTick()
  emitScrollEndIfNeeded({force: true})
}, {flush: 'post'})

watch(() => props.hasMore, (hasMore) => {
  if (hasMore) {
    hasReachedBottom.value = false
  }
})

watch(() => props.loading, (loading) => {
  if (loading && !props.loadingMore) {
    hasReachedBottom.value = false
  }
})

watch(() => props.loadingMore, async (loadingMore, previousLoadingMore) => {
  if (loadingMore || !previousLoadingMore) {
    return
  }

  await nextTick()
  emitScrollEndIfNeeded({force: true})
}, {flush: 'post'})
</script>

<template>
  <div class="relative contact-list-pane" :style="{ height: `${props.height}px` }">
    <template v-if="props.sessions.length > 0">
      <el-scrollbar ref="scrollbarRef" :height="props.height" @end-reached="handleEndReached">
        <div class="contact-list-content">
          <SessionContactItem
              v-for="item in props.sessions"
              :key="item.id"
              :item="item"
              :active="item.id === props.detailId"
              :batch-operation-visible="props.batchOperationVisible"
              :checked="props.isSessionChecked(item.id)"
              @select="handleContactSelect"
              @contextmenu="handleContextMenu"
              @check-change="handleSessionCheckChange"
          />
        </div>
        <div v-if="footerText" class="flex items-center gap-2 px-4 pb-2.5 pt-3 text-xs leading-none text-[#909399]">
          <div class="h-px flex-1 bg-[#EBEEF5]"></div>
          <div class="inline-flex items-center justify-center whitespace-nowrap py-1.5 text-[#909399]"
              :class="props.loadingMore ? 'text-primary' : ''"
          >
            <template v-if="props.loadingMore">
              <el-icon class="is-loading mr-1" size="14" color="#5861FE">
                <Loading/>
              </el-icon>
            </template>
            <span>{{ props.loadingMore ? (props.isEnglish ? 'Loading...' : '加载中...') : footerText }}</span>
          </div>
          <div class="h-px flex-1 bg-[#EBEEF5]"></div>
        </div>
        <div :style="{ height: `${props.spacerHeight}px` }"></div>
      </el-scrollbar>
    </template>
    <template v-else>
      <div v-if="!props.loading || props.loadingMore" class="flex h-full items-center justify-center px-4 py-8">
        <el-empty :description="emptyText" :image-size="100"/>
      </div>
    </template>

    <div v-if="props.loading && !props.loadingMore" class="absolute inset-0 z-10">
      <UnifiedLoadingState
          overlay
          :text="props.isEnglish ? 'Loading...' : '加载中...'"
      />
    </div>
  </div>
</template>

<style scoped>
.contact-list-pane {
  background: #fcfcfd;
}

.contact-list-content {
  padding: 6px 8px 0;
}
</style>

