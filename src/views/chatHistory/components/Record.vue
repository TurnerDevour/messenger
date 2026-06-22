<script setup lang="js">
import dayjs from "dayjs";
import {useChatRecordStore} from "@/store/modules/useChatRecordStore.js";
import {handleDownload} from "@/utils/tools.js";
import {staticFileUrl} from "@/utils/config.js";
import PreviewDialog from "@/views/home/dialog/PreviewDialog.vue";
import {getHistoryPage} from "@/api/fansMsg.js";
import MessageSelf from "./MessageItem/MessageSelf.vue";
import MessageOther from "./MessageItem/MessageOther.vue";
import {Search} from "@element-plus/icons-vue";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";

const props = defineProps({
  rowData: {
    type: Object,
    default: null
  },
  sendTime: {
    type: String,
    default: null
  },
  sendTimeEnd: {
    type: String,
    default: null
  }
})

const chatRecordStore = useChatRecordStore()
const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const recordWrapperRef = ref()
const recordFooterRef = ref()
const {availableHeight: recordScrollHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: recordWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [recordFooterRef],
  minHeight: 220,
})

const loading = ref(false);
const dateRange = ref(null)
const queryForm = ref({
  keyword: '',
  subMsgType: null,
  createTimeGte: null,
  createTimeLt: null,
  pageNum: 1,
  pageSize: 50
})
const total = ref(0) // 总条数
const conversationRecordList = ref([]) // 会话记录列表
let latestRecordRequestId = 0

const parseJsonSafely = (value, fallback = null) => {
  if (value == null || value === '') return fallback
  if (typeof value !== 'string') return value

  try {
    return JSON.parse(value)
  } catch (e) {
    return fallback
  }
}

function getAudioContent(message) {
  if (!message) return null

  if (message.msgType === 'refermsg') {
    return message.otherContent?.otherContent?.[0]?.type === 'audio'
        ? message.otherContent.otherContent[0]
        : null
  }

  return message.msgType === 'attachment' && message.otherContent?.[0]?.type === 'audio'
      ? message.otherContent[0]
      : null
}

function initializeAudioWaveform(message) {
  const audioData = getAudioContent(message)
  if (!audioData?.path) return

  if (Array.isArray(audioData.bars) && audioData.bars.length > 0 && audioData.duration) {
    remainingMap[message.id] = remainingMap[message.id] ?? audioData.duration
    return
  }

  const src = staticFileUrl + audioData.path
  const audio = new Audio(src)
  audio.preload = 'metadata'
  audio.addEventListener('loadedmetadata', () => {
    const durationMs = Math.ceil(audio.duration * 1000)
    audioData.duration = durationMs
    audioData.durationFormatted = formatTime(durationMs)
    audioData.bars = getBars(durationMs, message.id)
    remainingMap[message.id] = durationMs
  }, {once: true})
  audio.load()
}

const normalizeKeyword = (keyword) => {
  const value = typeof keyword === 'string' ? keyword.trim() : ''
  if (!value) return ''

  const normalizedValue = value.replace(/^\*+|\*+$/g, '')
  return normalizedValue ? `*${normalizedValue}*` : ''
}

const resetAudioState = () => {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio = null
  }

  playingId.value = null
  Object.keys(progressMap).forEach(key => delete progressMap[key])
  Object.keys(remainingMap).forEach(key => delete remainingMap[key])
  Object.keys(audioInstanceMap).forEach(key => delete audioInstanceMap[key])
  Object.keys(positionMap).forEach(key => delete positionMap[key])
}

const resetConversationRecordState = () => {
  latestRecordRequestId += 1
  loading.value = false
  total.value = 0
  conversationRecordList.value = []
  resetAudioState()
}

// 获取历史消息记录
const fetchConversationRecord = async () => {
  const requestId = ++latestRecordRequestId
  loading.value = true
  total.value = 0

  try {
    let params
    if (props.rowData) {
      params = {
        channelId: props.rowData?.channelId,
        channelUserId: props.rowData?.channelUserId,
      }
    } else {
      params = {
        channelId: chatRecordStore.conversationInfo?.channelId,
        channelUserId: chatRecordStore.conversationInfo?.channelUserId,
      }
    }

    if (!params.channelId || !params.channelUserId) {
      if (requestId === latestRecordRequestId) {
        conversationRecordList.value = []
        total.value = 0
      }
      return
    }

    const res = await getHistoryPage({
      ...params,
      ...queryForm.value,
      keyword: normalizeKeyword(queryForm.value.keyword)
    })

    if (requestId !== latestRecordRequestId) {
      return
    }

    if (res.status === 0) {
      const records = Array.isArray(res.data?.records) ? res.data.records : []

      conversationRecordList.value = records.map((message) => {
        const msg = {...message}

        if (msg.otherContent) {
          msg.otherContent = parseJsonSafely(msg.otherContent, null)

          if (msg.otherContent?.isSensitiveHit) {
            msg.sensitiveHitList = msg.otherContent.sensitiveHit?.map(word => ({word}))
          }

          if (msg.otherContent?.isProhibitedHit) {
            msg.prohibitedHitList = msg.otherContent.prohibitedHit?.map(word => ({word}))
          }

          if (msg.msgType === 'refermsg' && msg.otherContent?.otherContent) {
            msg.otherContent.otherContent = parseJsonSafely(msg.otherContent.otherContent, [])
          }
        }

        return msg
      })

      await nextTick()

      if (requestId !== latestRecordRequestId) {
        return
      }

      conversationRecordList.value.forEach((message) => {
        initializeAudioWaveform(message)
      })

      total.value = res.data.total
    }
  } catch (e) {
    if (requestId === latestRecordRequestId) {
      conversationRecordList.value = []
      total.value = 0
    }
    console.log(e)
  } finally {
    if (requestId === latestRecordRequestId) {
      loading.value = false
    }
  }
}

const handleDateChange = (value) => {
  if (value && value.length === 2) {
    queryForm.value.createTimeGte = value[0]
    queryForm.value.createTimeLt = value[1]

    fetchConversationRecord()
  } else {
    queryForm.value.createTimeGte = null
    queryForm.value.createTimeLt = null

    fetchConversationRecord()
  }
}

const handleSearch = () => {
  queryForm.value.pageNum = 1; // 重置页码
  fetchConversationRecord()
}

const messageType = ref(null)
const items = ref([
  {msgType: null, label: '全部'},
  {msgType: 'text', label: '文本'},
  {msgType: 'image', label: '图片'},
  {msgType: 'video', label: '视频'},
  {msgType: 'audio', label: '语音'},
  {msgType: 'file', label: '文件'},
])
const handleTypeClick = (item) => {
  messageType.value = item.msgType
  queryForm.value.subMsgType = item.label === '全部' ? null : [item.msgType]
  handleSearch()
}

const chatContainerRef = ref()
const handlePageChange = (page) => {
  queryForm.value.pageNum = page;
  fetchConversationRecord();
  resetAudioState()
  // 滚动到顶部
  if (chatContainerRef.value) {
    chatContainerRef.value.scrollTop = 0;
  }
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

// 音频实例、状态同原来
const playingId = ref(null);
const audioInstanceMap = reactive({});
const progressMap = reactive({});
const remainingMap = reactive({});
const positionMap = reactive({});
let currentAudio = null;
// 创建或获取音频实例
const createOrGetAudio = (item) => {
  const audioData = item.msgType === 'refermsg'
      ? item.otherContent?.otherContent[0]
      : item.otherContent[0];
  const src = staticFileUrl + audioData.path;

  let audio = audioInstanceMap[item.id];
  if (audio) return audio;

  audio = new Audio(src);
  audio.preload = 'auto';
  audioInstanceMap[item.id] = audio;

  audio.addEventListener('loadedmetadata', () => {
    const durationMs = Math.ceil(audio.duration * 1000);
    audioData.duration = durationMs;
    audioData.durationFormatted = formatTime(durationMs);
    audioData.bars = getBars(durationMs, item.id);
    remainingMap[item.id] = durationMs;
  });

  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const remainMs = Math.ceil((audio.duration - audio.currentTime) * 1000);
    progressMap[item.id] = audio.currentTime / audio.duration;
    remainingMap[item.id] = remainMs;
    audioData.durationFormatted = formatTime(remainMs);
  });

  audio.addEventListener('play', () => {
    playingId.value = item.id;
    currentAudio = audio;
  });

  audio.addEventListener('pause', () => {
    // 主动暂停(未播完)缓存当前位置
    if (audio.currentTime < audio.duration) {
      positionMap[item.id] = audio.currentTime;
      if (playingId.value === item.id) playingId.value = null;
    }
  });

  audio.addEventListener('ended', () => {
    playingId.value = null;
    progressMap[item.id] = 0;
    remainingMap[item.id] = audioData.duration;
    audio.currentTime = 0;
    positionMap[item.id] = 0;
  });

  return audio;
};
// 重置其他音频
const resetOthers = (keepId) => {
  Object.entries(audioInstanceMap).forEach(([id, a]) => {
    if (id !== keepId) {
      a.pause();
      a.currentTime = 0;
      progressMap[id] = 0;
      positionMap[id] = 0;
      if (a.duration) {
        remainingMap[id] = Math.ceil(a.duration * 1000);
      }
    }
  });
};
// 播放或暂停音频
const toggleAudio = (item) => {
  const audio = createOrGetAudio(item);

  // 同一个：播放中 -> 暂停
  if (!audio.paused && playingId.value === item.id) {
    positionMap[item.id] = audio.currentTime;
    audio.pause();
    return;
  }

  // 从暂停继续(同一条)
  if (audio.paused && playingId.value === null && positionMap[item.id] != null && playingId.value !== item.id) {
    // 不是切换，只是恢复
    // 不重置其它
  } else if (playingId.value !== item.id) {
    // 切换到新音频
    resetOthers(item.id);
  }

  // 恢复到暂停点
  if (positionMap[item.id] != null && positionMap[item.id] > 0 && Math.abs(audio.currentTime - positionMap[item.id]) > 0.05) {
    audio.currentTime = positionMap[item.id];
  }

  audio.play().catch(() => {
  });
};
// 生成随机波形高度数组（每秒一个 bar）
const getBars = (duration, id) => {
  const MAX_BARS = 30
  const ms = duration ?? remainingMap[id] ?? 0
  const sec = Math.max(Math.ceil(ms / 1000), 1)
  const count = Math.min(sec, MAX_BARS)
  return Array.from({length: count}, () => Math.floor(Math.random() * 8) + 4)
}
// 格式化时长 mm:ss
const formatTime = (ms) => {
  if (typeof ms !== 'number' || isNaN(ms) || ms < 0) {
    return '00:00'
  }
  return dayjs().startOf('day').add(ms, 'millisecond').format('mm:ss');
}


watch(() => chatRecordStore?.conversationId, async (newVal) => {
  if (newVal) {
    queryForm.value.pageNum = 1; // 重置页码
    queryForm.value.keyword = ''; // 重置关键词
    dateRange.value = []; // 重置时间范围
    queryForm.value.createTimeGte = null; // 重置开始时间
    queryForm.value.createTimeLt = null; // 重置结束时间
    messageType.value = null; // 重置筛选类型
    queryForm.value.subMsgType = null; // 重置子消息类型

    resetConversationRecordState()

    await fetchConversationRecord();
  } else {
    resetConversationRecordState()
  }
  // 滚动到顶部
  if (chatContainerRef.value) {
    chatContainerRef.value.scrollTop = 0;
  }
})

onMounted(() => {

  if (props.rowData) {
    queryForm.value.createTimeGte = props.sendTime || null
    queryForm.value.createTimeLt = props.sendTimeEnd || null
    dateRange.value = [props.sendTime, props.sendTimeEnd];
    fetchConversationRecord();
  } else if (chatRecordStore?.conversationId) {
    fetchConversationRecord();
  }
})

onUnmounted(() => {
  resetAudioState()
})

</script>

<template>
  <div :class="`flex h-full min-h-0 flex-col overflow-hidden ${rowData ? 'w-full p-2' : 'w-[55%]'}`">
    <div class="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div ref="pageControlsRef">
        <el-form class="px-3" :model="queryForm" inline @keyup.enter="fetchConversationRecord">
          <el-form-item label="关键词：">
            <el-input
                v-model="queryForm.keyword"
                placeholder="请输入关键词"
                clearable
                style="width: 150px;"
                @clear="fetchConversationRecord"
            />
          </el-form-item>

          <el-form-item label="时间区间：">
            <el-date-picker
                v-model="dateRange"
                type="datetimerange"
                value-format="YYYY-MM-DD HH:mm:ss"
                placeholder="请选择"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                @change="handleDateChange"
            />
          </el-form-item>

          <el-form-item>
            <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          </el-form-item>
        </el-form>

        <div class="flex items-center gap-2 px-3">
          <span class="text-xs">筛选：</span>
          <el-tag
              v-for="item in items"
              :key="item.label"
              class="cursor-pointer"
              :type="messageType === item.msgType ? 'primary' : 'info'"
              round
              effect="plain"
              @click="handleTypeClick(item)"
          >
            {{ item.label }}
          </el-tag>
        </div>

        <template v-if="!rowData">
          <div v-if="chatRecordStore.conversationInfo?.remarkName || chatRecordStore.conversationInfo?.nickName" class="my-3 flex w-full items-center">
            <div class="h-10 w-full bg-gray-100 px-3 text-sm leading-10">与 “{{ chatRecordStore.conversationInfo?.remarkName || chatRecordStore.conversationInfo?.nickName }}” 的会话记录</div>
          </div>
        </template>
      </div>

      <div ref="recordWrapperRef" class="flex-1 min-h-0">
        <el-scrollbar v-loading="loading" :height="recordScrollHeight" class="flex-1">
          <div ref="chatContainerRef" class="flex-1 overflow-y-auto">
            <div v-if="conversationRecordList.length">
              <template v-for="item in conversationRecordList" :key="item.id">
                <!-- 本人 -->
                <message-self
                    v-if="item.messageDirection === 2 && !(['location', 'revoke'].includes(item.msgType))"
                    :item="item"
                    :playing-id="playingId"
                    :remaining-map="remainingMap"
                    @toggle-audio="toggleAudio"
                    @preview="handlePreview"
                    @download="handleDownload"
                />

                <!-- 对方 -->
                <message-other
                    v-else-if="item.messageDirection === 1 && !(['location', 'revoke'].includes(item.msgType))"
                    :item="item"
                    :row-data="rowData"
                    :playing-id="playingId"
                    :remaining-map="remainingMap"
                    @toggle-audio="toggleAudio"
                    @preview="handlePreview"
                    @download="handleDownload"
                />
              </template>
            </div>
            <template v-else>
              <el-empty description="暂无数据"/>
            </template>
          </div>
        </el-scrollbar>
      </div>

      <div ref="recordFooterRef" class="mt-1.5 min-h-[32px] shrink-0">
        <pagination
            v-if="total > 0"
            class="flex justify-center"
            :page-size="queryForm.pageSize"
            :current-page="queryForm.pageNum"
            :total="total"
            layout="prev, pager, next"
            @current-change="handlePageChange"
        />
      </div>
    </div>

    <!--预览Dialog-->
    <preview-dialog
        :preview-item="previewItem"
        :preview-visible="previewVisible"
        @update:previewVisible="previewVisible=$event"
    />
  </div>
</template>

<style scoped lang="scss">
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
</style>
