<script setup>
import {ArrowDown, Check} from '@element-plus/icons-vue'

const referenceRef = ref(null)
const popoverContentRef = ref(null)

const props = defineProps({
  loading: {
    type: Boolean,
    default: false
  },
  visible: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: '筛选会话',
  },
  filterTabActive: {
    type: String,
    default: 'channelAccount',
  },
  filterIconColor: {
    type: String,
    default: '#999999',
  },
  selectedChannelIdsApplied: {
    type: Array,
    default: () => [],
  },
  selectedAccountIdsApplied: {
    type: Array,
    default: () => [],
  },
  fbAndInsAccountList: {
    type: Array,
    default: () => [],
  },
  selectedAccountIds: {
    type: Array,
    default: () => [],
  },
  channelName: {
    type: String,
    default: null,
  },
  checkAllChannels: {
    type: Boolean,
    default: false,
  },
  isIndeterminateChannels: {
    type: Boolean,
    default: false,
  },
  channelList: {
    type: Array,
    default: () => [],
  },
  selectedChannelIds: {
    type: Array,
    default: () => [],
  },
  labelList: {
    type: Array,
    default: () => [],
  },
  dateCreateTimeRange: {
    type: Array,
    default: null,
  },
  dateLastChatTimeRange: {
    type: Array,
    default: null,
  },
})

const emit = defineEmits([
  'update:visible',
  'update:filter-tab-active',
  'update:channel-name',
  'update:check-all-channels',
  'update:selected-channel-ids',
  'update:date-create-time-range',
  'update:date-last-chat-time-range',
  'toggle-account',
  'channel-name-input',
  'check-all-channels-change',
  'channel-group-change',
  'open-tag-dialog',
  'remove-tag',
  'create-time-change',
  'last-chat-time-change',
  'reset',
  'confirm',
])

const visibleModel = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value),
})

const filterTabActiveModel = computed({
  get: () => props.filterTabActive,
  set: (value) => emit('update:filter-tab-active', value),
})

const channelNameModel = computed({
  get: () => props.channelName,
  set: (value) => emit('update:channel-name', value),
})

const checkAllChannelsModel = computed({
  get: () => props.checkAllChannels,
  set: (value) => emit('update:check-all-channels', value),
})

const selectedChannelIdsModel = computed({
  get: () => props.selectedChannelIds,
  set: (value) => emit('update:selected-channel-ids', value),
})

const dateCreateTimeRangeModel = computed({
  get: () => props.dateCreateTimeRange,
  set: (value) => emit('update:date-create-time-range', value),
})

const dateLastChatTimeRangeModel = computed({
  get: () => props.dateLastChatTimeRange,
  set: (value) => emit('update:date-last-chat-time-range', value),
})

const isClickInsideDatePanel = (event) => {
  const target = event.target
  if (target instanceof Element && target.closest('.session-filter-date-popper')) {
    return true
  }

  const path = typeof event.composedPath === 'function' ? event.composedPath() : []
  return path.some(node => node instanceof Element && node.classList?.contains('session-filter-date-popper'))
}

const handleReferenceClick = () => {
  visibleModel.value = !visibleModel.value
}

const handleDocumentPointerDown = (event) => {
  if (!props.visible) return

  const target = event.target
  if (!(target instanceof Node)) return

  if (referenceRef.value?.contains(target)) return
  if (popoverContentRef.value?.contains(target)) return
  if (isClickInsideDatePanel(event)) return

  visibleModel.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
})
</script>

<template>
  <div class="ml-2">
    <el-popover
        :visible="visibleModel"
        :title="props.title"
        width="700"
        placement="bottom-start"
        trigger="click"
    >
      <template #reference>
        <div
            ref="referenceRef"
            :class="[
              'flex shrink-0 cursor-pointer items-center justify-center rounded-[10px] border p-1.5 transition-colors duration-200',
              props.visible || props.filterIconColor === '#5861FE'
                ? 'border-[#C7CBFF] bg-[#F5F7FF] text-[#5861FE]'
                : 'border-[var(--el-border-color)] text-[#999999] hover:border-[#C7CBFF] hover:bg-[#F5F7FF] hover:text-[#5861FE]'
            ]"
            @click.stop="handleReferenceClick"
        >
          <svg-icon color="currentColor" icon-class="filter_fill" size="18px"/>
        </div>
      </template>

      <div ref="popoverContentRef">
        <div class="border-b"></div>

        <el-tabs v-model="filterTabActiveModel" tab-position="left" stretch class="filter-tabs" style="height: 100%;">
          <el-tab-pane name="channelAccount">
            <template #label>
              <div class="flex items-center w-full">
                <el-badge is-dot :offset="[-5, 15]" color="#ABABFC" v-show="props.selectedChannelIdsApplied.length > 0 || props.selectedAccountIdsApplied.some(id => id !== 0)"/>
                <div class="text-xs ml-2">社媒渠道</div>
              </div>
            </template>
            <div class="relative h-full" style="padding: 10px;">
              <div class="w-full flex border-b">
                <div class="w-1/2 border-r">
                  <template v-if="props.fbAndInsAccountList.length > 0">
                    <div v-for="item in props.fbAndInsAccountList" :key="item.id" class="flex flex-col">
                      <div class="flex items-center w-full">
                        <div v-if="item.channelType === 'title'" class="flex items-center mt-2 text-[#999999]">
                          <span class="text-xs">{{ item.title }}</span>
                          <span class="text-xs">（{{ item.qty }}）</span>
                        </div>

                        <div class="w-full flex-1 cursor-pointer my-2 text-[#424242]" @click="emit('toggle-account', item)">
                          <span class="text-sm">{{ item.channelTypeName }}</span>
                        </div>
                        <div v-if="props.selectedAccountIds.includes(item.id)" class="mr-2">
                          <el-icon size="14" color="#5861FE">
                            <Check/>
                          </el-icon>
                        </div>
                      </div>
                      <div :class="`${item.border ? 'border-b' : ''}`"></div>
                    </div>
                  </template>
                  <template v-else>
                    <el-empty :image-size="50" description="暂无数据"/>
                  </template>
                </div>

                <div class="w-1/2">
                  <div class="p-1.5">
                    <el-input
                        v-model="channelNameModel"
                        placeholder="请输入账号名称搜索"
                        prefix-icon="Search"
                        clearable
                        @input="emit('channel-name-input')"
                    />
                  </div>
                  <div class="px-2 pb-1">
                    <el-checkbox
                        v-model="checkAllChannelsModel"
                        :indeterminate="props.isIndeterminateChannels"
                        @change="emit('check-all-channels-change', $event)"
                    >
                      全选
                    </el-checkbox>
                  </div>
                  <el-scrollbar v-loading="loading" :height="140">
                    <div v-if="props.channelList.length > 0">
                      <div v-for="item in props.channelList" :key="item.channelId" class="my-2 flex items-center px-2">
                        <el-checkbox-group v-model="selectedChannelIdsModel" @change="emit('channel-group-change', $event)">
                          <el-checkbox :value="item.channelId"/>
                        </el-checkbox-group>

                        <div class="ml-2 flex w-full min-w-0 items-center justify-between gap-2">
                          <div class="min-w-0 flex-1 truncate text-sm text-[#424242]" :title="item.channelName || '--'">
                            {{ item.channelName || '--' }}
                          </div>
                          <el-tag
                              v-if="item?.channelAccountsStatus?.messengerStatus !== 1"
                              size="small"
                              type="info"
                              round
                              class="shrink-0"
                          >
                             无效
                          </el-tag>
                        </div>
                      </div>
                    </div>
                    <div v-else class="p-5">
                      <el-empty :image-size="50" description="暂无数据"/>
                    </div>
                  </el-scrollbar>
                </div>
              </div>

              <div class="relative w-full h-10 mt-2">
                <div class="w-full flex justify-center absolute bottom-0 left-0">
                  <el-button plain @click="emit('reset')">重置</el-button>
                  <el-button style="margin-left: 40px;" type="primary" @click="emit('confirm')">确定</el-button>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane name="customerTags">
            <template #label>
              <div class="flex items-center w-full">
                <el-badge is-dot :offset="[-5, 15]" color="#ABABFC" v-show="props.labelList.length > 0"/>
                <div class="text-xs ml-2">客户标签</div>
              </div>
            </template>
            <div class="relative h-full" style="padding: 10px;">
              <div class="flex items-center mt-4">
                <el-form label-position="top" class="w-full">
                  <el-row :gutter="24">
                    <el-col :span="24">
                      <el-form-item label="标签：">
                        <div class="flex items-center w-full min-h-8 border rounded p-1 cursor-pointer" @click="emit('open-tag-dialog')">
                          <div class="flex items-center flex-1 flex-wrap gap-1">
                            <el-tag v-for="tag in props.labelList" :key="tag.id" closable type="info" @close="emit('remove-tag', tag)">
                              {{ tag.tagText }}
                            </el-tag>
                          </div>
                          <el-icon size="20" color="#999" class="flex items-center ml-2">
                            <ArrowDown/>
                          </el-icon>
                        </div>
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <div class="w-full flex justify-center mt-4">
                    <el-button plain @click="emit('reset')">重置</el-button>
                    <el-button style="margin-left: 40px;" type="primary" @click="emit('confirm')">筛选</el-button>
                  </div>
                </el-form>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane name="others">
            <template #label>
              <div class="flex items-center w-full">
                <el-badge is-dot :offset="[-5, 15]" color="#ABABFC" v-show="props.dateCreateTimeRange !== null || props.dateLastChatTimeRange !== null"/>
                <div class="text-xs ml-2">其他</div>
              </div>
            </template>
            <div class="relative h-full" style="padding: 10px;">
              <div class="flex items-center mt-4">
                <el-form label-position="top" class="w-full">
                  <el-row :gutter="24">
                    <el-col :span="12">
                      <el-form-item label="会话创建时间：">
                        <el-date-picker
                            v-model="dateCreateTimeRangeModel"
                            type="daterange"
                            popper-class="session-filter-date-popper"
                            value-format="YYYY-MM-DD"
                            placeholder="请选择"
                            range-separator="至"
                            start-placeholder="开始日期"
                            end-placeholder="结束日期"
                            @mousedown.stop
                            @click.stop
                            @change="emit('create-time-change', $event)"
                        />
                      </el-form-item>
                    </el-col>
                    <el-col :span="12">
                      <el-form-item label="最后回复时间：">
                        <el-date-picker
                            v-model="dateLastChatTimeRangeModel"
                            type="daterange"
                            popper-class="session-filter-date-popper"
                            value-format="YYYY-MM-DD"
                            placeholder="请选择"
                            range-separator="至"
                            start-placeholder="开始日期"
                            end-placeholder="结束日期"
                            @mousedown.stop
                            @click.stop
                            @change="emit('last-chat-time-change', $event)"
                        />
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <div class="w-full flex justify-center mt-4">
                    <el-button plain @click="emit('reset')">重置</el-button>
                    <el-button style="margin-left: 40px;" type="primary" @click="emit('confirm')">筛选</el-button>
                  </div>
                </el-form>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </el-popover>
  </div>
</template>
