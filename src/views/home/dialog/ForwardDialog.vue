<script setup>
import {getFansSessionPage} from "@/api/fans.js";
import {forwardMsg} from "@/api/fansMsg.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {HUMAN_AGENT_TAG_TYPE, ONE_DAY_MINUTES, SEVEN_DAYS_MINUTES} from "@/utils/chatConstants.js";
import {staticFileUrl} from "@/utils/config.js";
import {getCustomerDisplayName, useCanShowRemarkName} from "@/views/home/hooks/useCustomerDisplayName.js";
import {Loading, Search} from "@element-plus/icons-vue";
import {ElMessage} from "element-plus";

const MAX_FORWARD_CONTACT_COUNT = 10

const props = defineProps({
  forwardVisible: {
    type: Boolean,
    default: false,
  },
  selectedMessages: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['update:forwardVisible'])
const sessionStore = useSessionStore()
const canShowRemarkName = useCanShowRemarkName()

const contactLoading = ref(false)
const contactLoadingMore = ref(false)
const contactList = ref([])
const selectedContacts = ref([])
const keyTxt = ref('')
const contactScrollbarRef = ref()
const forwardLoading = ref(false)
const contactPage = ref({
  current: 1,
  size: 100,
})
const contactPages = ref(0)
const hasMoreContacts = computed(() => contactPage.value.current < contactPages.value)
const isForwardContactLimitReached = computed(() => selectedContacts.value.length >= MAX_FORWARD_CONTACT_COUNT)

const getContactName = (contact) => getCustomerDisplayName(contact, canShowRemarkName.value, '-')

const getContactKey = (contact) => {
  return [contact?.id, contact?.channelId, contact?.channelUserId, contact?.fansType]
      .filter(item => item != null)
      .join('__')
}

const getContactChannelKey = (contact) => {
  if (contact?.channelId == null || contact?.channelUserId == null) return ''

  return `${contact.channelId}__${contact.channelUserId}`
}

const selectedContactKeySet = computed(() => new Set(selectedContacts.value.map(getContactKey)))
const currentSessionContactKey = computed(() => getContactChannelKey(sessionStore.detailInfo))

const isContactSelected = (contact) => {
  return selectedContactKeySet.value.has(getContactKey(contact))
}

const isCurrentSessionContact = (contact) => {
  return !!currentSessionContactKey.value && getContactChannelKey(contact) === currentSessionContactKey.value
}

const getContactDisabledReason = (contact) => {
  if (isCurrentSessionContact(contact)) return 'currentSession'
  if (!isContactSelected(contact) && isForwardContactLimitReached.value) return 'limit'

  return ''
}

const isContactCheckboxDisabled = (contact) => {
  return !!getContactDisabledReason(contact)
}

const showForwardContactLimitError = () => {
  ElMessage.error(`最多只能选择${MAX_FORWARD_CONTACT_COUNT}个联系人`)
}

const showCurrentSessionContactError = () => {
  ElMessage.error('不能转发给当前会话联系人')
}

const showContactDisabledError = (reason) => {
  if (reason === 'currentSession') {
    showCurrentSessionContactError()
    return
  }

  if (reason === 'limit') {
    showForwardContactLimitError()
  }
}

const getForwardTagType = (contact) => {
  const sinceLastActive = Number(contact?.sinceLastActive)

  return Number.isFinite(sinceLastActive) &&
  sinceLastActive >= ONE_DAY_MINUTES &&
  sinceLastActive <= SEVEN_DAYS_MINUTES ? HUMAN_AGENT_TAG_TYPE : null
}

const buildForwardParams = () => {
  return {
    msgIds: props.selectedMessages
        .map(item => item?.id)
        .filter(item => item != null),
    targets: selectedContacts.value
        .filter(contact => !isCurrentSessionContact(contact))
        .map(contact => ({
          channelId: contact?.channelId,
          channelUserId: contact?.channelUserId,
          tagType: getForwardTagType(contact),
        }))
  }
}

const getContactList = async (isLoadMore = false) => {
  if (contactLoading.value || contactLoadingMore.value) return
  if (isLoadMore && !hasMoreContacts.value) return

  const nextPage = isLoadMore ? contactPage.value.current + 1 : 1

  if (isLoadMore) {
    contactLoadingMore.value = true
  } else {
    contactLoading.value = true
  }

  try {
    const res = await getFansSessionPage({
      keyTxt: keyTxt.value,
      current: nextPage,
      size: contactPage.value.size,
    })

    if (res.status === 0) {
      const records = Array.isArray(res.data?.records) ? res.data.records : []
      contactPages.value = res.data?.pages || 0
      contactPage.value.current = nextPage
      contactList.value = isLoadMore ? [...contactList.value, ...records] : records
    }
  } catch (e) {
    console.log(e)
    if (!isLoadMore) {
      contactList.value = []
      contactPages.value = 0
      contactPage.value.current = 1
    }
  } finally {
    contactLoading.value = false
    contactLoadingMore.value = false
  }
}

const handleSearchKeyTxt = () => {
  contactPage.value.current = 1
  contactPages.value = 0
  getContactList()
  nextTick(() => contactScrollbarRef.value?.setScrollTop?.(0))
}

const handleContactScrollEnd = (direction) => {
  if ((direction || 'bottom') !== 'bottom') return

  getContactList(true)
}

const toggleContact = (contact) => {
  const disabledReason = getContactDisabledReason(contact)

  if (disabledReason) {
    showContactDisabledError(disabledReason)
    return
  }

  const key = getContactKey(contact)

  if (!selectedContactKeySet.value.has(key)) {
    selectedContacts.value = [...selectedContacts.value, contact]
  } else {
    selectedContacts.value = selectedContacts.value.filter(item => getContactKey(item) !== key)
  }
}

const handleContactCheckboxClick = (contact) => {
  showContactDisabledError(getContactDisabledReason(contact))
}

const removeSelectedContact = (contact) => {
  const key = getContactKey(contact)
  selectedContacts.value = selectedContacts.value.filter(item => getContactKey(item) !== key)
}

const handleClose = () => {
  emit('update:forwardVisible', false)
}

const handleConfirm = async () => {
  if (forwardLoading.value) return

  const params = buildForwardParams()

  if (params.msgIds.length === 0) {
    ElMessage.error('请选择需要转发的消息')
    return
  }

  if (params.targets.length === 0) {
    ElMessage.error('请选择转发联系人')
    return
  }

  const hasInvalidTarget = params.targets.some(item => !item.channelId || !item.channelUserId)
  if (hasInvalidTarget) {
    ElMessage.error('转发联系人信息不完整')
    return
  }

  forwardLoading.value = true
  try {
    const res = await forwardMsg(params)
    if (res.status === 0) {
      ElMessage.success('转发成功')
      handleClose()
    }
  } catch (e) {
    console.log(e)
    ElMessage.error('转发失败')
  } finally {
    forwardLoading.value = false
  }
}

watch(() => props.forwardVisible, (visible) => {
  if (!visible) return

  keyTxt.value = ''
  contactPage.value.current = 1
  contactPages.value = 0
  selectedContacts.value = []
  getContactList()
})
</script>

<template>
  <CustomDialog
      :model-value="forwardVisible"
      :show-footer="false"
      title="转发消息"
      show-close-btn-color
      width="760px"
      @close="handleClose"
      @confirm="handleConfirm"
      destroy-on-close
  >
    <div class="flex h-[520px] flex-row gap-4 text-sm text-[#303133]">
      <div class="flex w-1/2 min-w-0 flex-col rounded-xl border border-[#EBEEF5] bg-white">
        <div class="flex h-12 flex-shrink-0 items-center justify-between gap-3 border-b border-[#EBEEF5] px-4">
          <el-input
              v-model="keyTxt"
              class="min-w-0 flex-1"
              placeholder="请输入昵称/备注搜索"
              :prefix-icon="Search"
              clearable
              @input="handleSearchKeyTxt"
          />
          <div class="text-xs text-[#909399]">已选 {{ selectedContacts.length }}</div>
        </div>

        <div v-loading="contactLoading" class="min-h-0 flex-1">
          <el-scrollbar ref="contactScrollbarRef" height="100%" @end-reached="handleContactScrollEnd">
            <div class="p-2">
              <template v-if="contactList.length > 0">
                <div
                    v-for="contact in contactList"
                    :key="getContactKey(contact)"
                    :class="[
                      'mb-1.5 flex flex-row items-start rounded-xl border px-3 py-2.5 transition last:mb-0',
                      isContactSelected(contact) ? 'border-[#E1DFFF] bg-[#F5F4FE]' : 'border-transparent bg-white hover:border-[#ECEEF5] hover:bg-[#FAFBFF]'
                    ]"
                >
                  <div class="mr-2" @click.capture="handleContactCheckboxClick(contact)">
                    <el-checkbox
                        :model-value="isContactSelected(contact)"
                        :disabled="isContactCheckboxDisabled(contact)"
                        @change="() => toggleContact(contact)"
                    />
                  </div>

                  <div class="relative flex-shrink-0">
                    <el-image
                        :src="staticFileUrl + contact.avatar"
                        :preview-src-list="[staticFileUrl + contact.avatar]"
                        hide-on-click-modal
                        class="h-10 w-10 rounded-full"
                        lazy
                    >
                      <template #error>
                        <img alt="" class="h-10 w-10 rounded-full" src="@/assets/images/avatar.png"/>
                      </template>
                    </el-image>

                    <div class="absolute bottom-[-2px] right-[-2px] z-[2] flex h-[17px] w-[17px] items-center justify-center rounded-full bg-white shadow-[0_1px_4px_rgba(15,23,42,0.12)]">
                      <template v-if="contact.channelType === 'messenger'">
                        <img v-if="contact.fansType === 3" class="h-[13px] w-[13px] rounded" src="@/assets/images/messenger.png" alt=""/>
                        <img v-else-if="contact.fansType === 1" class="h-[13px] w-[13px] rounded" src="@/assets/images/messenger3.png" alt=""/>
                      </template>
                      <img v-else-if="contact.channelType === 'instagram'" class="h-[13px] w-[13px]" src="@/assets/images/instagram.png" alt=""/>
                    </div>
                  </div>

                  <div class="ml-2.5 min-w-0 flex-1">
                    <div class="line-clamp-1 break-all text-sm text-[#303133]">{{ getContactName(contact) }}</div>
                    <div class="mt-1 flex min-h-[16px] items-center gap-1">
                      <svg-icon icon-class="house" size="12px" color="#9ca3af"/>
                      <span class="line-clamp-1 text-xs text-gray-400">{{ contact.channelName || '-' }}</span>
                    </div>
                    <div class="mt-0.5 flex min-h-[16px] items-center gap-1">
                      <svg-icon icon-class="cs-user" size="12px" color="#9ca3af"/>
                      <span class="line-clamp-1 text-xs text-gray-400">{{ contact.employeeName || '-' }}</span>
                    </div>
                  </div>
                </div>

                <div v-if="contactLoadingMore || !hasMoreContacts" class="flex items-center gap-2 px-2 pb-2.5 pt-3 text-xs leading-none text-[#909399]">
                  <div class="h-px flex-1 bg-[#EBEEF5]"></div>
                  <div class="inline-flex items-center justify-center whitespace-nowrap py-1.5" :class="contactLoadingMore ? 'text-primary' : 'text-[#909399]'">
                    <el-icon v-if="contactLoadingMore" class="is-loading mr-1" size="14" color="#5861FE">
                      <Loading/>
                    </el-icon>
                    <span>{{ contactLoadingMore ? '加载中...' : '没有更多了' }}</span>
                  </div>
                  <div class="h-px flex-1 bg-[#EBEEF5]"></div>
                </div>
              </template>

              <el-empty v-else-if="!contactLoading" description="暂无联系人"/>
            </div>
          </el-scrollbar>
        </div>
      </div>

      <div class="flex w-1/2 min-w-0 flex-col rounded-xl border border-[#EBEEF5] bg-white">
        <div class="flex h-12 flex-shrink-0 items-center justify-between border-b border-[#EBEEF5] px-4">
          <div class="font-medium text-[#303133]">转发{{ selectedMessages.length }}条信息给：</div>
          <div class="text-xs text-[#909399]">{{ selectedContacts.length }} 人</div>
        </div>

        <div class="min-h-0 flex-1">
          <el-scrollbar height="100%">
            <div class="p-2">
              <template v-if="selectedContacts.length > 0">
                <div
                    v-for="contact in selectedContacts"
                    :key="getContactKey(contact)"
                    class="mb-1.5 flex flex-row items-center rounded-xl bg-[#FAFBFF] px-3 py-2.5 last:mb-0"
                >
                  <el-image
                      :src="staticFileUrl + contact.avatar"
                      :preview-src-list="[staticFileUrl + contact.avatar]"
                      hide-on-click-modal
                      class="h-9 w-9 flex-shrink-0 rounded-full"
                      lazy
                  >
                    <template #error>
                      <img alt="" class="h-9 w-9 rounded-full" src="@/assets/images/avatar.png"/>
                    </template>
                  </el-image>

                  <div class="ml-2.5 min-w-0 flex-1 line-clamp-1 break-all text-sm text-[#303133]">{{ getContactName(contact) }}</div>

                  <button
                      type="button"
                      class="ml-3 flex h-7 w-7 flex-shrink-0 items-center justify-center text-[#999999] transition hover:text-primary"
                      @click="removeSelectedContact(contact)"
                  >
                    <svg-icon icon-class="close" color="currentColor" size="16"/>
                  </button>
                </div>
              </template>

              <el-empty v-else description="请选择联系人"/>
            </div>
          </el-scrollbar>
        </div>

        <div class="flex h-14 flex-shrink-0 items-center justify-center gap-4 border-t border-[#EBEEF5]">
          <el-button @click="handleClose">取消</el-button>
          <el-button type="primary" :loading="forwardLoading" @click="handleConfirm">确定</el-button>
        </div>
      </div>
    </div>
  </CustomDialog>
</template>

