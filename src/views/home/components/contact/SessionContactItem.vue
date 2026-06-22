<script setup>
import {staticFileUrl} from '@/utils/config.js'
import {
  useCanShowCsrName,
  useCanShowCustomerTags,
  useCanShowSocialAccount,
  useCustomerDisplayName,
} from '@/views/home/hooks/useCustomerDisplayName.js'

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
  active: {
    type: Boolean,
    default: false,
  },
  batchOperationVisible: {
    type: Boolean,
    default: false,
  },
  checked: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['select', 'contextmenu', 'check-change'])

const displayCustomerName = useCustomerDisplayName(computed(() => props.item), '-')
const canShowCustomerTags = useCanShowCustomerTags()
const canShowSocialAccount = useCanShowSocialAccount()
const canShowCsrName = useCanShowCsrName()
const visibleCustomerTags = computed(() => {
  if (!canShowCustomerTags.value || !Array.isArray(props.item.tags)) {
    return []
  }

  return props.item.tags.slice(0, 5)
})
const hiddenCustomerTagCount = computed(() => {
  if (!canShowCustomerTags.value || !Array.isArray(props.item.tags) || props.item.tags.length <= 5) {
    return 0
  }

  return props.item.tags.length - 5
})
const shouldShowTagRow = computed(() => props.item.oauthStatus !== 1 || visibleCustomerTags.value.length > 0 || hiddenCustomerTagCount.value > 0)
</script>

<template>
  <div :class="[
         'group relative mb-1.5 cursor-pointer overflow-hidden rounded-xl border border-transparent transition-all duration-300 ease-out last:mb-0',
         active ? 'bg-[#f5f4fe] border-[#E1DFFF] shadow-[0_6px_16px_rgba(88,97,254,0.06),0_2px_6px_rgba(15,23,42,0.04)]' : 'bg-white hover:border-[#ECEEF5] hover:bg-[#FAFBFF] hover:shadow-[0_4px_12px_rgba(15,23,42,0.04)]'
       ]"
       @click="emit('select', props.item)"
       @contextmenu.prevent="emit('contextmenu', props.item, $event)"
  >
    <div :class="`absolute right-[-1px] top-0 bottom-0 w-[5px] bg-primary origin-center transition-all duration-300 ease-out ${active ? 'opacity-100 scale-y-100 shadow-[0_0_14px_rgba(88,97,254,0.32)]' : 'opacity-0 scale-y-90'}`"></div>
    <div v-if="props.item.settop !== 0" class="absolute left-0 top-0">
      <svg-icon color="#424242" icon-class="top" size="30px"/>
    </div>
    <div class="py-2.5">
      <div class="flex items-start px-3.5">
        <el-checkbox
            v-show="batchOperationVisible"
            class="pr-2 pt-0.5 no-label"
            :model-value="checked"
            @change="emit('check-change', props.item.id, $event)"
            @click.stop
        />
        <div class="relative">
          <div class="relative">
            <el-image
                :src="staticFileUrl + props.item.avatar"
                :preview-src-list="[staticFileUrl + props.item.avatar]"
                hide-on-click-modal
                class="w-10 h-10 rounded-full"
                alt=""
                lazy
            >
              <template #error>
                <div class="image-slot">
                  <img alt="" class="w-10 h-10 rounded-full" src="@/assets/images/avatar.png"/>
                </div>
              </template>
            </el-image>
            <div
                v-if="props.item.unreadQty > 0"
                :class="props.item.setquiet !== 0
                  ? 'absolute right-[2px] top-[2px] z-[2] inline-flex items-center justify-center'
                  : 'absolute right-[-5px] top-[-8px] z-[2] inline-flex items-center justify-center'"
            >
              <div v-if="props.item.setquiet !== 0" class="w-1.5 h-1.5 rounded-full bg-[#5861FE] shadow-[0_0_0_2px_#ffffff,0_1px_4px_rgba(15,23,42,0.16)]"></div>
              <div v-else-if="props.item.unreadQty <= 99" class="inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#5861FE] px-1 text-[9px] font-semibold leading-none text-white shadow-[0_0_0_2px_#ffffff,0_2px_6px_rgba(15,23,42,0.14)]">{{ props.item.unreadQty }}</div>
              <div v-else class="inline-flex h-[17px] min-w-[22px] items-center justify-center rounded-full bg-[#5861FE] px-1 text-[9px] font-semibold leading-none text-white shadow-[0_0_0_2px_#ffffff,0_2px_6px_rgba(15,23,42,0.14)]">99+</div>
            </div>
            <div v-if="props.item.setinvalid !== 0" class="absolute top-0 left-0 w-10 h-10 rounded-full bg-black bg-opacity-70 text-center leading-10 text-xs text-white">无效</div>
          </div>
          <div class="absolute bottom-[-2px] right-[-2px] z-[2] flex h-[17px] w-[17px] items-center justify-center rounded-full bg-white shadow-[0_1px_4px_rgba(15,23,42,0.12)]">
            <template v-if="props.item.channelType === 'messenger'">
              <img v-if="props.item.fansType === 3" class="h-[13px] w-[13px] rounded" src="@/assets/images/messenger.png" alt=""/>
              <img v-else-if="props.item.fansType === 1" class="h-[13px] w-[13px] rounded" src="@/assets/images/messenger3.png" alt=""/>
            </template>

            <template v-else-if="props.item.channelType === 'instagram'">
              <img class="h-[13px] w-[13px]" src="@/assets/images/instagram.png" alt=""/>
            </template>
          </div>
        </div>

        <div class="ml-2.5 w-full min-w-0">
          <div class="flex min-h-[22px] items-center gap-2">
            <div class="flex min-w-0 flex-1 items-center">
              <span class="line-clamp-1 break-all text-sm">{{ displayCustomerName }}</span>
              <div v-if="props.item.duplicateFanStatus === 1" class="ml-2 flex-shrink-0">
                <span class="inline-flex min-h-5 items-center justify-center rounded-full border border-[#d6d3d1] bg-[#fafaf9] px-[7px] text-[11px] font-medium leading-none text-[#78716c]">重粉</span>
              </div>
            </div>
            <div class="flex-shrink-0 pl-2 text-xs text-[#909399]">
              <span>{{ props.item.lastChatTime }}</span>
            </div>
          </div>

          <div class="mt-1 flex min-h-[18px] items-center gap-1.5">
            <div class="flex-1 line-clamp-1 break-all text-xs text-gray-400">{{ props.item.lastChatMsg }}</div>
            <svg-icon v-if="props.item.setcollect !== 0" icon-class="collection_fill" size="14px"/>
            <svg-icon v-if="props.item.setquiet !== 0" icon-class="no_disturb" size="14px"/>
          </div>

          <div v-if="canShowSocialAccount" class="mt-1 flex min-h-[16px] items-center gap-1">
            <div>
              <svg-icon icon-class="house" size="12px" color="#9ca3af"/>
            </div>
            <span class="mt-0.5 line-clamp-1 text-xs text-gray-400">{{ props.item.channelName }}</span>
          </div>

          <div v-if="canShowCsrName" class="mt-0.5 flex min-h-[16px] items-center gap-1">
            <div>
              <svg-icon icon-class="cs-user" size="12px" color="#9ca3af"/>
            </div>
            <span class="mt-0.5 line-clamp-1 text-xs text-gray-400">{{ props.item.employeeName }}</span>
          </div>

          <div v-if="shouldShowTagRow" class="mt-1.5 flex items-start">
            <div class="flex flex-wrap items-center gap-1.5">
              <el-tag v-if="props.item.oauthStatus !== 1" class="[--el-tag-bg-color:#eef2ff] [--el-tag-border-color:transparent] [--el-tag-border-radius:999px] [--el-tag-font-size:11px] [--el-tag-padding:0_8px] [--el-tag-text-color:#5861fe] h-5 leading-[18px]" effect="dark" type="info" size="small" round>授权无效</el-tag>
              <template v-if="visibleCustomerTags.length > 0">
                <el-tag
                    v-for="tag in visibleCustomerTags"
                    :key="tag.id"
                    class="[--el-tag-border-radius:999px] [--el-tag-font-size:11px] [--el-tag-padding:0_8px] h-5 leading-[18px]"
                    size="small"
                    color="#EBEBFF"
                    style="color: #5861FE; border: none;"
                    round
                >
                  {{ tag.tagText }}
                </el-tag>
                <span v-if="hiddenCustomerTagCount > 0" class="ml-1 flex-shrink-0 text-xs text-[#5861FE]">等{{ hiddenCustomerTagCount }}个标签</span>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
