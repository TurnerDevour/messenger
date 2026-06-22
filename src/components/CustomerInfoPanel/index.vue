<script setup>
import {Avatar} from "@element-plus/icons-vue";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {staticFileUrl} from "@/utils/config.js";

const props = defineProps({
  title: {
    type: String,
    default: '客户资料'
  },
  emptyDescription: {
    type: String,
    default: '暂无数据'
  },
  cronyInfo: {
    type: Object,
    default: null
  },
  tagList: {
    type: Array,
    default: () => []
  },
  sessionInfo: {
    type: Object,
    default: null
  },
  showSessionInfo: {
    type: Boolean,
    default: true
  }
})

const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const scrollWrapperRef = ref()
const {availableHeight: customerInfoScrollHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: scrollWrapperRef,
  observeRefs: [pageControlsRef],
  minHeight: 180,
})

const defaultSessionInfo = Object.freeze({
  settop: 0,
  setcollect: 0,
  setquiet: 0,
  setinvalid: 0
})

const normalizedTagList = computed(() => Array.isArray(props.tagList) ? props.tagList : [])
const normalizedSessionInfo = computed(() => props.sessionInfo ?? defaultSessionInfo)
</script>

<template>
  <div class="relative h-full min-h-0 overflow-hidden bg-white">
    <div ref="pageControlsRef" class="mb-1 min-h-10 border-b border-[#F0F2F5] flex items-center">
      <div class="flex items-center h-full px-5">
        <div class="flex-1">
          <div class="flex items-center">
            <el-icon class="mr-1" color="#666">
              <Avatar/>
            </el-icon>
            <div class="text-sm">{{ title }}</div>
          </div>
        </div>
      </div>
    </div>

    <div ref="scrollWrapperRef" class="h-full min-h-0 overflow-hidden">
      <el-scrollbar :height="customerInfoScrollHeight">
        <div v-if="cronyInfo" class="h-full pb-5">
          <div class="customer-section">
            <div class="info-section-title">基本信息</div>

            <div class="info-row">
              <div class="info-label w-12 flex-shrink-0 whitespace-nowrap">昵称</div>
              <div class="flex items-center flex-1 min-w-0 justify-end">
                <div class="flex items-center w-5">
                  <el-image :src="staticFileUrl + cronyInfo.avatar" alt="" class="w-5 h-5 rounded-full">
                    <template #error>
                      <div>
                        <img alt="" class="rounded" src="@/assets/images/avatar.png"/>
                      </div>
                    </template>
                  </el-image>
                </div>
                <div class="max-w-48 min-w-0 flex justify-end px-1.5">
                  <el-text truncated>{{ cronyInfo.nickName }}</el-text>
                </div>
              </div>
            </div>

            <div class="info-row">
              <div class="info-label flex-1">备注</div>
              <div class="w-48 flex items-center justify-end">
                <p class="truncate ml-2">{{ cronyInfo.remarkName }}</p>
              </div>
            </div>

            <div class="flex flex-col">
              <div class="info-textarea-row">
                <div class="w-full flex items-center justify-between text-xs">
                  <div class="info-label w-12">描述</div>
                </div>
                <div class="w-full flex">
                  <div class="w-full">
                    <el-input
                        :model-value="cronyInfo.remark"
                        style="width: 100%;"
                        disabled
                        type="textarea"
                        :rows="5"
                        placeholder="请输入备注"
                        resize="none"
                        :maxlength="100"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div class="info-tags-row">
              <div class="info-label shrink-0">标签</div>
              <div class="w-full flex items-start">
                <div class="flex flex-wrap gap-1 flex-1">
                  <el-tag
                      v-for="tag in normalizedTagList"
                      :key="tag.id"
                      size="small"
                      color="#EBEBFF"
                      style="color: #5861FE;border: none;"
                      round
                  >
                    {{ tag.tagText }}
                  </el-tag>
                </div>
              </div>
            </div>
          </div>

          <div class="customer-section mt-3">
            <div class="info-section-title">社媒账号</div>

            <div class="account-card-wrap">
              <div class="account-card">
                <div class="relative w-10 h-10 rounded-full">
                  <el-image :src="staticFileUrl + cronyInfo.channelAvatar" alt="" class="w-10 h-10 rounded-full">
                    <template #error>
                      <div class="image-slot">
                        <img alt="" class="w-10 h-10 rounded-full" src="@/assets/images/avatar.png"/>
                      </div>
                    </template>
                  </el-image>

                  <div class="absolute bottom-0 right-0">
                    <img v-if="cronyInfo.channelType === 'messenger'" class="w-4 h-4 rounded" src="@/assets/images/messenger.png" alt=""/>
                    <img v-else-if="cronyInfo.channelType === 'instagram'" class="w-4 h-4" src="@/assets/images/instagram.png" alt=""/>
                  </div>
                </div>
                <div class="w-full ml-2">
                  <div class="flex items-center">
                    <div class="flex items-center mx-1 flex-1">
                      <el-tooltip
                          class="box-item"
                          effect="dark"
                          :content="cronyInfo.channelName"
                          placement="top"
                      >
                        <span class="line-clamp-1 break-all text-sm">{{ cronyInfo.channelName || '-' }}</span>
                      </el-tooltip>
                    </div>
                  </div>
                  <div class="my-1 flex items-center">
                    <div class="flex-1 line-clamp-1 break-all mx-1 text-xs text-gray-400">
                      <span v-if="cronyInfo.channelType === 'messenger'">Facebook私信</span>
                      <span v-if="cronyInfo.channelType === 'instagram'">Instagram私信</span>
                    </div>
                  </div>
                </div>
                <div class="text-xs flex-shrink-0 flex items-center">
                  <el-tag v-if="cronyInfo.oauthStatus === 1" class="mr-1" effect="dark" type="success" size="small" round>授权有效</el-tag>
                  <el-tag v-else class="mr-1" effect="dark" type="info" size="small" round>授权无效</el-tag>
                </div>
              </div>
            </div>
          </div>

          <div v-if="showSessionInfo" class="customer-section mt-3">
            <div class="info-section-title">会话信息</div>

            <div class="session-list">
              <div class="session-item">
                <div class="text-xs pr-2">置顶会话</div>
                <el-switch
                    :model-value="normalizedSessionInfo.settop"
                    :active-value="1"
                    :inactive-value="0"
                    active-text="开启"
                    inactive-text="关闭"
                    inline-prompt
                    disabled
                    style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                />
              </div>

              <div class="session-item">
                <div class="text-xs pr-2">收藏</div>
                <el-switch
                    :model-value="normalizedSessionInfo.setcollect"
                    :active-value="1"
                    :inactive-value="0"
                    active-text="是"
                    inactive-text="否"
                    inline-prompt
                    disabled
                    style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                />
              </div>

              <div class="session-item">
                <div class="text-xs pr-2">消息免打扰</div>
                <el-switch
                    :model-value="normalizedSessionInfo.setquiet"
                    :active-value="1"
                    :inactive-value="0"
                    active-text="是"
                    inactive-text="否"
                    inline-prompt
                    disabled
                    style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                />
              </div>

              <div class="session-item">
                <div class="text-xs pr-2">无效会话</div>
                <el-switch
                    :model-value="normalizedSessionInfo.setinvalid"
                    :active-value="1"
                    :inactive-value="0"
                    active-text="是"
                    inactive-text="否"
                    inline-prompt
                    disabled
                    style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                />
              </div>
            </div>
          </div>
        </div>
        <div v-else class="py-10">
          <el-empty :description="emptyDescription"/>
        </div>
      </el-scrollbar>
    </div>
  </div>
</template>

<style scoped lang="scss">
.customer-section {
  display: flex;
  flex-direction: column;
}

.info-section-title {
  margin: 0 12px;
  height: 32px;
  line-height: 32px;
  padding: 0 12px;
  font-size: 14px;
  font-weight: 700;
  color: #303133;
}

.info-row {
  display: flex;
  align-items: center;
  padding: 8px 24px;
  min-height: 36px;
  font-size: 12px;
}

.info-textarea-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 24px;
}

.info-tags-row {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 8px 24px;
}

.info-label {
  color: #606266;
}

.account-card-wrap {
  padding: 4px 20px 0;
}

.account-card {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 12px;
  border: 1px solid #E4E0FF;
  border-radius: 12px;
  background: #f5f4fe;
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 24px 0;
}

.session-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 32px;
}

:deep(.el-text) {
  font-size: 12px;
}

:deep(.el-textarea.is-disabled .el-textarea__inner) {
  padding: 10px 12px;
  color: #606266;
  line-height: 1.6;
  background: #fafafa;
  border-color: #ebeef5;
}
</style>

