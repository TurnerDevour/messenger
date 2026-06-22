<script lang="js" setup>
import EmojiPackage from "@/components/EmojiPackage/EmojiPackage.vue";
import {staticFileUrl} from '@/utils/config.js'
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useCustomerDisplayName} from "@/views/home/hooks/useCustomerDisplayName.js";
import {addOrUpdateSubAccountApi} from "@/api/tenantAccount.js";
import {Loading} from "@element-plus/icons-vue";
import {ElMessage} from "element-plus";
import {replyFbpostComment, replyInspostComment} from "@/api/insAndFbPost.js";
import {translateCronyMsg} from "@/api/translate.js";

const props = defineProps({
  replyVisible: Boolean,
  replyItem: Object
})

const tenantAccountStore = useTenantAccountStore()
const sessionStore = useSessionStore()
const emit = defineEmits(['update:replyVisible', 'refreshComments'])

const displayCustomerName = useCustomerDisplayName(computed(() => sessionStore.detailInfo), '客户')
const previewTime = computed(() => props.replyItem?.createTime?.split(' ')[1] || '')
const previewCustomerAvatar = computed(() => `${staticFileUrl}${sessionStore.detailInfo?.avatar || ''}`)

// 选择表情
const editAreaRef = ref()
const handleSelectEmoji = (emoji) => {
  if (document.activeElement !== editAreaRef.value) {
    editAreaRef.value?.focus()
    document.execCommand('insertHTML', false, emoji.i)
  }
}

const viewOriginalPost = (item) => {
  window.open(item.otherContent.post.postUrl, '_blank')
}

const handleSendTranslateChange = async (val) => {
  try {
    await addOrUpdateSubAccountApi({
      id: tenantAccountStore.userInfo?.id,
      sendTranslation: val,
    })

    await tenantAccountStore.getUserInfoStorage()

    if (tenantAccountStore.userInfo?.sendTranslation) {
      ElMessage.success('已启用自动翻译功能')
    } else {
      ElMessage.info('已关闭自动翻译功能')
    }
  } catch (e) {
    await tenantAccountStore.getUserInfoStorage()
  }
}

const message = ref(null)
const replyLoading = ref(false)
const translateLoading = ref(false)
const handleTranslateMsg = async (item) => {
  if (!item?.id || translateLoading.value) return

  translateLoading.value = true
  try {
    const res = await translateCronyMsg({
      msgId: item.id
    })

    if (res.status === 0) {
      item.lastTranslation = res.data.translation
    }
  } catch (e) {
    console.log(e)
  } finally {
    translateLoading.value = false
  }
}

const handleSendComment = async () => {
  replyLoading.value = true
  try {
    const res = sessionStore.detailInfo?.channelType === 'instagram'
        ? await replyInspostComment({msgId: props.replyItem.id, replyText: message.value})
        : await replyFbpostComment({msgId: props.replyItem.id, replyText: message.value})

    if (res.status === 0) {
      ElMessage.success('回复成功')
      message.value = null
      emit('refreshComments')
      handleClose()
    }
  } catch (e) {
    console.log(e)
  } finally {
    replyLoading.value = false
  }
}

const handleClose = () => {
  message.value = null
  emit('update:replyVisible', false)
}
</script>


<template>
  <CustomDialog
      :model-value="replyVisible"
      :show-footer="false"
      :showCancelButton="false"
      :showConfirmButton="false"
      title="回复评论"
      show-close-btn-color
      width="40%"
      destroy-on-close
      @close="handleClose"
  >

    <div class="m-5">
      <div class="overflow-hidden rounded-[20px] border border-[rgba(88,97,254,0.08)] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)] [background-image:radial-gradient(circle_at_top_left,rgba(88,97,254,0.04),transparent_30%),linear-gradient(180deg,#ffffff_0%,#fcfdff_100%)]">
        <div class="flex">
          <div class="flex flex-1 border-r border-dashed border-slate-200">
            <div class="p-4">
              <el-avatar :src="previewCustomerAvatar">
                <img alt="" class="h-10 w-10 rounded" src="@/assets/images/avatar.png"/>
              </el-avatar>
            </div>

            <div class="w-full p-4 pr-5">
              <div class="flex w-full flex-wrap items-center justify-between gap-2">
                <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                  <div class="text-sm font-medium text-slate-800">
                    {{ displayCustomerName }}
                  </div>
                  <div class="text-xs text-slate-400">{{ previewTime }}</div>
                  <div class="inline-flex items-center rounded-full border border-[rgba(88,97,254,0.08)] bg-[rgba(88,97,254,0.05)] px-2.5 py-1 text-xs leading-none text-[#667085]">
                    评论
                  </div>
                </div>
              </div>

              <el-scrollbar :max-height="300" class="mt-3">
                <div class="rounded-[18px] border border-[rgba(88,97,254,0.06)] bg-white px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] [background-image:linear-gradient(180deg,rgba(88,97,254,0.015)_0%,rgba(124,132,255,0.035)_100%)]">
                  <div class="flex items-start gap-2">
                    <div class="mt-0.5 flex-1 break-words text-sm leading-6 text-slate-700">
                      <span class="inline whitespace-pre-wrap break-words">{{ replyItem.content }}</span>
                    </div>
                    <button
                        class="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(88,97,254,0.10)] bg-[linear-gradient(135deg,rgba(88,97,254,0.06)_0%,rgba(255,106,162,0.04)_100%)] transition-all duration-200 hover:-translate-y-px hover:border-[rgba(88,97,254,0.16)] hover:bg-[linear-gradient(135deg,rgba(88,97,254,0.10)_0%,rgba(255,106,162,0.06)_100%)]"
                        :class="{ 'opacity-50 pointer-events-none': translateLoading }"
                        type="button"
                        @click="handleTranslateMsg(replyItem)"
                    >
                      <img class="h-4 w-4" src="@/assets/images/comment_translate.png" alt="翻译"/>
                    </button>
                  </div>
                </div>

                <div v-if="translateLoading || replyItem.lastTranslation" class="mt-3 flex items-start">
                  <div
                      :class="[
                        'flex w-fit max-w-full items-start gap-1.5 rounded-2xl border px-3 py-2.5 text-sm shadow-[0_4px_12px_rgba(15,23,42,0.04)]',
                        translateLoading
                          ? 'border-[rgba(88,97,254,0.14)] bg-[linear-gradient(135deg,rgba(88,97,254,0.08)_0%,rgba(255,106,162,0.04)_100%)]'
                          : 'border-[rgba(88,97,254,0.08)] bg-[linear-gradient(135deg,rgba(88,97,254,0.03)_0%,rgba(255,106,162,0.02)_100%)]'
                      ]"
                  >
                    <div class="flex-shrink-0 text-sm font-medium text-slate-500">翻译：</div>
                    <div class="flex items-center text-sm leading-6 text-slate-600">
                      <template v-if="translateLoading">
                        <el-icon class="is-loading mr-1" :size="12" color="#5861FE">
                          <Loading/>
                        </el-icon>
                        <span>翻译中...</span>
                      </template>
                      <template v-else>
                        <span>{{ replyItem.lastTranslation }}</span>
                      </template>
                    </div>
                  </div>
                </div>
              </el-scrollbar>
            </div>
          </div>

          <div
              class="flex h-full w-52 cursor-pointer items-start gap-3 border-l border-[rgba(88,97,254,0.05)] p-4 transition-colors duration-200 [background-image:radial-gradient(circle_at_top_right,rgba(255,106,162,0.04),transparent_30%),linear-gradient(180deg,rgba(248,249,255,0.9)_0%,rgba(255,255,255,0.96)_100%)] hover:[background-image:radial-gradient(circle_at_top_right,rgba(255,106,162,0.07),transparent_34%),linear-gradient(180deg,rgba(242,244,255,0.94)_0%,rgba(255,255,255,0.98)_100%)]"
              @click="viewOriginalPost(replyItem)"
          >
            <div class="overflow-hidden rounded-xl bg-slate-100">
              <el-image :src="replyItem.otherContent?.post?.mediaPath" class="h-20 w-20 rounded-xl" fit="cover">
                <template #error>
                  <img class="h-20 w-20 object-fill" src="@/assets/images/4d3ea5.jpeg" alt=""/>
                </template>
              </el-image>
            </div>
            <div class="flex h-full min-w-0 flex-1 flex-col">
              <div class="mb-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">帖子预览</div>
              <div class="min-h-16 break-all text-xs leading-5 text-slate-600 line-clamp-4">
                {{ replyItem.otherContent?.post?.postText }}
              </div>
              <div class="mt-auto pt-2 text-xs font-medium text-[#5861FE]">查看原帖</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="flex items-center h-10 w-full bg-white border-t border-b">
      <div class="flex items-center w-full h-full px-4">
        <!--表情-->
        <el-popover
            :disabled="sessionStore.isSend || !sessionStore.detailInfo?.id || sessionStore.detailInfo?.oauthStatus !== 1"
            :width="0" placement="top-start" popper-style="padding: 0">
          <template #reference>
            <div class="flex items-center justify-center hover:bg-gray-100 w-12 h-full">
              <svg-icon color="#424242" icon-class="smile" size="22"/>
            </div>
          </template>

          <!--表情包-->
          <emoji-package @selectEmoji="handleSelectEmoji"/>
        </el-popover>
      </div>
    </div>

    <div class="flex items-start py-5 px-4 space-x-4">
      <div class="w-10 h-10">
        <el-avatar :src="staticFileUrl + replyItem.channelAvatar">
          <img alt="" class="w-10 h-10 rounded" src="@/assets/images/avatar.png"/>
        </el-avatar>
      </div>
      <div class="flex-1">
        <el-input
            ref="editAreaRef"
            v-model="message"
            type="textarea"
            :rows="6"
            :placeholder="`以“${sessionStore.detailInfo.channelName}”身份回复评论`"
            :maxlength="500"
            resize="none"
        />

        <div class="flex items-center mt-2">
          <div class="flex-1">
            <el-checkbox
                :checked="tenantAccountStore.userInfo?.sendTranslation"
                label="自动翻译成对方语言"
                @change="handleSendTranslateChange"
            />
          </div>

          <el-button
              type="primary"
              :disabled="!message"
              :loading="replyLoading"
              @click="handleSendComment"
          >
            <template #icon>
              <div class="w-5 h-5">
                <img class="w-full h-full" src="@/assets/images/send-message.png" alt="">
              </div>
            </template>
            <div>发送</div>
          </el-button>
        </div>
      </div>
    </div>
  </CustomDialog>
</template>

<style lang="scss" scoped>
:deep(.el-textarea__inner) {
  background-color: #fafafa;
  border: none;
  box-shadow: none;
}

:deep(.el-textarea__inner:hover) {
  box-shadow: none;
}

:deep(.el-textarea__inner:focus) {
  box-shadow: none;
  outline: none;
}
</style>
