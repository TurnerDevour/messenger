<script setup lang="js">
import {staticFileUrl} from "@/utils/config.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {useChatRecordStore} from "@/store/modules/useChatRecordStore.js";
import {getFansSessionPage} from "@/api/fans.js";
import dayjs from "dayjs";
import {Loading} from "@element-plus/icons-vue";

const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const scrollWrapperRef = ref()
const {availableHeight: sessionScrollHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: scrollWrapperRef,
  observeRefs: [pageControlsRef],
  minHeight: 180,
})
const chatRecordStore = useChatRecordStore()

// 处理搜索输入
const keyTxt = ref('') // 搜索联系人
const handleSearch = () => {
  pageCurrent.value = 1
  fetchConversations()
}

// 处理联系人点击事件
const handleContact = (item) => {
  chatRecordStore.setConversation(item)
}

const conversationList = ref([])
const pages = ref(0) // 总页数
const pageCurrent = ref(1) // 当前页
const pageSize = ref(20) // 每页显示条数
const isLoading = ref(false)
const isLoadingMore = ref(false)
let latestConversationRequestId = 0

const resetConversationListState = () => {
  conversationList.value = []
  pages.value = 0
  pageCurrent.value = 1
  isLoading.value = false
  isLoadingMore.value = false
  chatRecordStore.setConversation(null)
}

const fetchConversations = async (append = false) => {
  if (append) {
    if (isLoadingMore.value) return
    isLoadingMore.value = true
  } else {
    isLoading.value = true
  }

  const requestId = ++latestConversationRequestId
  const requestPage = append ? pageCurrent.value : 1

  try {
    const res = await getFansSessionPage({
      keyTxt: keyTxt.value,
      current: requestPage,
      size: pageSize.value,
      fansOwner: chatRecordStore?.customerAccountId,
      channelId: chatRecordStore?.channelId,
      channelUserId: chatRecordStore?.channelUserId,
    })

    if (requestId !== latestConversationRequestId) {
      return
    }

    pages.value = res.data.pages || 0;

    if (res.status === 0) {
      const records = res.data.records.map(item => {
        if (dayjs().format('YYYY-MM-DD') === dayjs(item.lastChatTime).format('YYYY-MM-DD')) {
          item.lastChatTime = dayjs(item.lastChatTime).format('HH:mm')
        } else if (dayjs().subtract(1, 'day').format('YYYY-MM-DD') === dayjs(item.lastChatTime).format('YYYY-MM-DD')) {
          item.lastChatTime = '昨天';
        } else {
          item.lastChatTime = dayjs(item.lastChatTime).format('YYYY年MM月DD日')
        }
        return item
      })

      if (append) {
        conversationList.value = conversationList.value.concat(records)
      } else {
        chatRecordStore.setConversation(records[0] || null)
        conversationList.value = records
      }
      pageCurrent.value = requestPage + 1
    }
  } catch (e) {
    if (requestId === latestConversationRequestId && !append) {
      resetConversationListState()
    }
    console.log(e)
  } finally {
    if (requestId === latestConversationRequestId) {
      isLoading.value = false
      isLoadingMore.value = false
    }
  }
}

const loadMore = async (direction) => {
  if (
      direction === 'bottom' &&
      pageCurrent.value <= pages.value &&
      !isLoadingMore.value &&
      !isLoading.value
  ) {
    await fetchConversations(true)
  }
}

watch(() => chatRecordStore?.customerAccountId, (newVal) => {
  if (newVal) {
    resetConversationListState()
    fetchConversations()
  } else {
    latestConversationRequestId += 1
    resetConversationListState()
  }
})

watch(() => chatRecordStore.lineAccountId, (newVal) => {
  if (newVal) {
    resetConversationListState()
    fetchConversations()
  } else {
    latestConversationRequestId += 1
    resetConversationListState()
  }
})

onMounted(() => {
  if (chatRecordStore?.customerAccountId) {
    resetConversationListState()
    fetchConversations()
  }
})
</script>

<template>
  <div class="w-[25%] border-r border-gray-200">
    <div ref="pageControlsRef">
      <div class="px-3 mt-4 flex items-center">
        <svg-icon icon-class="list" color="#2c2c2c" size="20"/>
        <span class="text-sm ml-1">会话列表</span>
      </div>

      <div class="px-3 my-3">
        <el-input v-model="keyTxt" placeholder="请输入名称搜索" prefix-icon="Search" clearable @input="handleSearch"/>
      </div>
    </div>

    <template v-if="conversationList.length > 0">
      <div ref="scrollWrapperRef">
        <el-scrollbar v-loading="isLoading" :height="sessionScrollHeight" @end-reached="loadMore">
        <div v-for="item in conversationList"
             :key="item.id"
             :class="`relative border-b cursor-pointer ${item.id === chatRecordStore.conversationId ? 'bg-gray-100' : ''}`"
             @click="handleContact(item)"
        >
          <div class="p-2 flex items-center">
            <!--头像-->
            <div class="relative">
              <div class="relative">
                <el-image :src="staticFileUrl+item.avatar" alt="" class="w-10 h-10 rounded-full">
                  <template #error>
                    <div class="image-slot">
                      <img alt="" class="w-10 h-10 rounded-full" src="@/assets/images/avatar.png"/>
                    </div>
                  </template>
                </el-image>
              </div>
            </div>
            <!--内容-->
            <div class="w-full ml-2.5">
              <!--上-->
              <div class="flex items-center">
                <div class="flex items-center flex-1">
                  <el-tooltip
                      class="box-item"
                      effect="dark"
                      :content="item.remarkName || item.nickName"
                      placement="top"
                  >
                    <span class="text-sm line-clamp-1 break-all">{{ item.remarkName || item.nickName }}</span>
                  </el-tooltip>

                </div>
                <!--重粉标记-->
                <div v-if="item.duplicateFanStatus === 1" class="text-stone-500 text-xs mx-1.5 flex-shrink-0">
                  <span class="p-0.5 border border-stone-400 rounded">重粉</span>
                </div>
                <div class="text-xs flex-shrink-0">
                  <span>{{ item.lastChatTime }}</span>
                </div>
              </div>
              <!--下-->
              <div class="flex items-center ">
                <div class="flex-1 line-clamp-1 break-all mx-1 text-xs text-gray-400">{{ item.lastChatMsg }}</div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="isLoadingMore" class="text-center text-xs mt-1 text-gray-500">
          <el-icon class="is-loading" size="28" color="#909399">
            <Loading/>
          </el-icon>
        </div>

        <div v-else-if="pageCurrent > pages" class="text-center py-2 text-xs text-gray-500">
          没有更多数据了
        </div>
        </el-scrollbar>
      </div>
    </template>
    <template v-else>
      <div v-if="isLoading" class="flex justify-center py-6 text-sm text-gray-500">
        <el-icon class="is-loading" size="28" color="#909399">
          <Loading/>
        </el-icon>
      </div>
      <el-empty v-else description="暂无数据" :image-size="100"/>
    </template>
  </div>
</template>

<style scoped lang="scss">
:deep(.el-input__wrapper) {
  border-radius: 50px;
}

:deep(.el-scrollbar) {
  height: initial;
  max-height: 100%;
}
</style>
