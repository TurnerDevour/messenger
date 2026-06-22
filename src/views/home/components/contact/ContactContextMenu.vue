<script setup>
import {computed, ref} from 'vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  left: {
    type: Number,
    default: 0,
  },
  top: {
    type: Number,
    default: 0,
  },
  selectedMenu: {
    type: Object,
    default: null,
  },
  currentUserId: {
    type: [String, Number],
    default: null,
  },
  permShift: {
    type: Number,
    default: 0,
  },
  isEnglish: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'set-group',
  'assign-session',
  'batch-set',
  'set-top',
  'cancel-set-top',
  'set-collect',
  'cancel-set-collect',
  'set-quiet',
  'cancel-set-quiet',
  'set-read',
  'set-unread',
  'set-invalid',
  'cancel-set-invalid',
])

const menuRootRef = ref()
const isOwnedByCurrentUser = computed(() => String(props.selectedMenu?.owner ?? '') === String(props.currentUserId ?? ''))

const containsTarget = (target) => menuRootRef.value?.contains(target) ?? false
const getHeight = () => menuRootRef.value?.getBoundingClientRect()?.height ?? 0

defineExpose({
  containsTarget,
  getHeight,
})
</script>

<template>
  <ul
      v-if="props.visible && props.selectedMenu"
      ref="menuRootRef"
      class="absolute z-[3000] m-0 list-none rounded bg-white py-[5px] text-xs font-normal text-[#212121] shadow-[2px_2px_3px_0_rgba(0,0,0,.3)]"
      :style="{ left: `${props.left}px`, top: `${props.top}px` }"
  >
    <li v-if="isOwnedByCurrentUser" class="m-0 flex cursor-pointer items-center px-4 py-[7px] hover:bg-[#f5f5f5] hover:text-[#5861FE]">
      <div class="w-full" @click="emit('set-group')">
        <svg-icon icon-class="menu_group" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Set Group' : '设置分组' }}</span>
      </div>
    </li>
    <li v-if="props.permShift === 1" class="m-0 flex cursor-pointer items-center px-4 py-[7px] hover:bg-[#f5f5f5] hover:text-[#5861FE]" @click="emit('assign-session')">
      <svg-icon icon-class="menu_assign_session" size="16" color="currentColor"/>
      <span class="ml-1">{{ props.isEnglish ? 'Session Transfer' : '会话转移' }}</span>
    </li>
    <li class="m-0 flex cursor-pointer items-center px-4 py-[7px] hover:bg-[#f5f5f5] hover:text-[#5861FE]">
      <div v-if="props.selectedMenu.settop === 0" class="w-full" @click="emit('set-top')">
        <svg-icon icon-class="menu_top" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Pin Top' : '设置置顶' }}</span>
      </div>
      <div v-else class="w-full" @click="emit('cancel-set-top')">
        <svg-icon icon-class="cancel_menu_top" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Unpin' : '取消置顶' }}</span>
      </div>
    </li>
    <li class="m-0 flex cursor-pointer items-center px-4 py-[7px] hover:bg-[#f5f5f5] hover:text-[#5861FE]">
      <div v-if="props.selectedMenu.setcollect === 0" class="w-full" @click="emit('set-collect')">
        <svg-icon icon-class="menu_collect" size="18" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Collect' : '设置收藏' }}</span>
      </div>
      <div v-else class="w-full" @click="emit('cancel-set-collect')">
        <svg-icon icon-class="cancel_menu_collect" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'UnCollect' : '取消收藏' }}</span>
      </div>
    </li>
    <li class="m-0 flex cursor-pointer items-center px-4 py-[7px] hover:bg-[#f5f5f5] hover:text-[#5861FE]">
      <div v-if="props.selectedMenu.setquiet === 0" class="w-full" @click="emit('set-quiet')">
        <svg-icon icon-class="menu_quiet" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Mute' : '消息免打扰' }}</span>
      </div>
      <div v-else class="w-full" @click="emit('cancel-set-quiet')">
        <svg-icon icon-class="cancel_menu_quiet" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Unmute' : '关闭免打扰' }}</span>
      </div>
    </li>
    <li class="m-0 flex cursor-pointer items-center px-4 py-[7px] hover:bg-[#f5f5f5] hover:text-[#5861FE]">
      <div v-if="props.selectedMenu.unreadQty > 0" class="w-full" @click="emit('set-read')">
        <svg-icon icon-class="sign_unread" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Make Read' : '标记已读' }}</span>
      </div>
      <div v-else class="w-full" @click="emit('set-unread')">
        <svg-icon icon-class="sign_unread" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Make Unread' : '标记未读' }}</span>
      </div>
    </li>
    <li class="m-0 flex cursor-pointer items-center px-4 py-[7px] hover:bg-[#f5f5f5] hover:text-[#5861FE]">
      <div v-if="props.selectedMenu.setinvalid === 0" @click="emit('set-invalid')">
        <svg-icon icon-class="menu_invalid" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Mark Invalid' : '标记无效客户' }}</span>
      </div>
      <div v-else @click="emit('cancel-set-invalid')">
        <svg-icon icon-class="cancel_menu_invalid" size="16" color="currentColor"/>
        <span class="ml-1">{{ props.isEnglish ? 'Unmark' : '取消标记无效' }}</span>
      </div>
    </li>
    <li class="m-0 flex cursor-pointer items-center px-4 py-[7px] hover:bg-[#f5f5f5] hover:text-[#5861FE]" @click="emit('batch-set')">
      <svg-icon icon-class="menu_batch" size="16" color="currentColor"/>
      <span class="ml-1">{{ props.isEnglish ? 'Batch Operation' : '批量操作' }}</span>
    </li>
  </ul>
</template>


