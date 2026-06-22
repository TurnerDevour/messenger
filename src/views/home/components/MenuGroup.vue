<script setup>
import emitter from '@/hooks/useEventBus.js'
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {Setting} from "@element-plus/icons-vue";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import GroupDialog from "@/views/home/dialog/GroupDialog.vue";
import {CLOS_BATCH_OPERATION} from "@/utils/EventConfig.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

const {tableHeight} = useTableHeight()
const scrollWrapperRef = ref()
const bottomActionRef = ref()
const {availableHeight: groupScrollHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: scrollWrapperRef,
  bottomRefs: [bottomActionRef],
  minHeight: 180,
  offset: 24,
})
const sessionStore = useSessionStore()
const tenantAccountStore = useTenantAccountStore()

const getGroupItemClasses = (isActive) => {
  return isActive
      ? 'border-primary bg-primary text-white shadow-[0_8px_18px_rgba(88,97,254,0.18)]'
      : 'border-[#ECEEF5] bg-white text-[#303133] hover:border-primary hover:bg-[#F7F8FF] hover:shadow-[0_8px_16px_rgba(88,97,254,0.08)]'
}

const getCreatorHintClasses = (isActive) => {
  return isActive ? 'text-white/80' : 'text-[#A0A4B8]'
}

// 点击会话分组
const handleGroupClick = (item) => {
  sessionStore.setGroupId(item.id)
  emitter.emit(CLOS_BATCH_OPERATION)
}

// 点击添加会话分组
const groupVisible = ref(false)
const handleAddGroup = () => {
  groupVisible.value = true
}

onMounted(() => {
  // 获取所有会话分组
  sessionStore.getAllGroupList()
})
</script>

<template>
  <div class="relative h-full min-h-0 w-[102px] overflow-hidden border-r border-[#EEF0F6] bg-[#FCFCFD] px-1.5">
    <div ref="scrollWrapperRef" class="h-full min-h-0 overflow-hidden">
      <el-scrollbar :height="groupScrollHeight">
        <div :class="[
              'relative mx-auto mt-3 flex w-[82px] cursor-pointer flex-col items-center justify-center rounded-lg border px-1 py-1 text-xs transition-all duration-200 ease-out',
              getGroupItemClasses(sessionStore.selectedGroupId === null),
            ]"
             @click="handleGroupClick(sessionStore.allGroupList.all)"
        >
          <div class="line-clamp-1">全部</div>
          <div class="mt-px">（{{ sessionStore.allGroupList.all?.fansCount || 0 }}）</div>
          <div v-if="sessionStore.allGroupList.all?.unreadQty>0"
               class="absolute -right-1 -top-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold leading-none text-white shadow-[0_0_0_2px_#ffffff,0_2px_6px_rgba(15,23,42,0.14)]"
          >
            {{ sessionStore.allGroupList.all?.unreadQty >= 99 ? '99+' : sessionStore.allGroupList.all?.unreadQty }}
          </div>
        </div>

        <div
            v-for="item in sessionStore.allGroupList.group"
            :key="item.id"
            v-show="item.isDisplay"
            :class="[
              'relative mx-auto mt-3 flex w-20 cursor-pointer flex-col items-center justify-center rounded-lg border px-1 py-1 text-xs transition-all duration-200 ease-out',
              getGroupItemClasses(sessionStore.selectedGroupId === item.id),
            ]"
            @click="handleGroupClick(item)"
        >
          <el-tooltip
              :disabled="item.isDefault"
              effect="dark"
              placement="right"
          >
            <template #content>
              <div class="text-xs text-white">
                <div class="flex items-center justify-start">
                  <span>创建人：</span>
                  <span>{{ item.employeeName || '-' }}</span>
                </div>
                <div class="flex items-center justify-start mt-1">
                  <span>创建时间：</span>
                  <span>{{ item.createTime || '-' }}</span>
                </div>
              </div>
            </template>

            <div class="flex flex-col items-center justify-center">
              <div class="line-clamp-1">{{ item.groupName }}</div>
              <div class="mt-px">（{{ item.fansCount }}）</div>
              <div
                  v-if="item.unreadQty>0"
                  class="absolute -right-1 -top-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold leading-none text-white shadow-[0_0_0_2px_#ffffff,0_2px_6px_rgba(15,23,42,0.14)]"
              >
                {{ item.unreadQty >= 99 ? '99+' : item.unreadQty }}
              </div>
              <div v-if="item.csrId !== tenantAccountStore.userInfo?.id && !item.isDefault" :class="['mt-px text-[10px] leading-tight', getCreatorHintClasses(sessionStore.selectedGroupId === item.id)]">由其他人创建</div>
            </div>
          </el-tooltip>
        </div>
      </el-scrollbar>
    </div>

    <div ref="bottomActionRef" class="absolute bottom-4 left-0 flex w-full items-center justify-center px-1.5">
      <div class="inline-flex min-h-9 w-full cursor-pointer items-center justify-center rounded-lg border border-[#D9DDFF] bg-[#F5F7FF] px-2 py-1.5 text-xs font-medium text-primary shadow-[0_6px_14px_rgba(88,97,254,0.08)] transition-all duration-200 ease-out hover:border-[#C7CDFF] hover:bg-[#EEF1FF] hover:shadow-[0_8px_18px_rgba(88,97,254,0.12)]" @click="handleAddGroup">
        <el-icon size="16" class="mr-1">
          <Setting/>
        </el-icon>
        <span>管理分组</span>
      </div>
    </div>


    <GroupDialog
        :group-visible="groupVisible"
        @update:groupVisible="groupVisible=$event"
    />
  </div>
</template>