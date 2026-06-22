<template>
  <div>
    <!-- 无回复评论 -->
    <div
        v-if="!item.otherContent?.isReply"
        class="my-4 flex overflow-hidden rounded-[20px] border border-[rgba(88,97,254,0.08)] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition-all duration-200 hover:border-[rgba(88,97,254,0.14)] hover:shadow-[0_14px_30px_rgba(88,97,254,0.08)] [background-image:radial-gradient(circle_at_top_left,rgba(88,97,254,0.04),transparent_30%),linear-gradient(180deg,#ffffff_0%,#fcfdff_100%)]"
    >
      <div class="flex flex-1 border-r border-dashed border-slate-200">
        <div class="p-4">
          <el-avatar :src="resolvedCustomerAvatar">
            <img alt="" class="h-10 w-10 rounded" src="@/assets/images/avatar.png"/>
          </el-avatar>
        </div>
        <div class="w-full p-4 pr-5">
          <div class="flex w-full flex-wrap items-center justify-between gap-2">
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
              <div class="text-sm font-medium text-slate-800">
                {{ resolvedCustomerDisplayName }}
              </div>
              <div class="text-xs text-slate-400">{{ timeString }}</div>
              <div class="inline-flex items-center rounded-full border border-[rgba(88,97,254,0.08)] bg-[rgba(88,97,254,0.05)] px-2.5 py-1 text-xs leading-none text-[#667085]">
                评论
              </div>
            </div>
            <div
                v-if="item.otherContent?.isDelete === 1"
                class="inline-flex items-center rounded-full border border-[rgba(250,173,20,0.12)] bg-[rgba(250,173,20,0.08)] px-2.5 py-1 text-xs leading-none text-[#9A6A12]"
            >
              该评论已删除
            </div>
            <div
                v-else-if="item.otherContent?.isHidden === 1"
                class="inline-flex items-center rounded-full border border-[rgba(250,173,20,0.12)] bg-[rgba(250,173,20,0.08)] px-2.5 py-1 text-xs leading-none text-[#9A6A12]"
            >
              该评论已隐藏
            </div>
          </div>

          <div class="mt-3 rounded-[18px] border border-[rgba(88,97,254,0.06)] bg-white px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] [background-image:linear-gradient(180deg,rgba(88,97,254,0.015)_0%,rgba(124,132,255,0.035)_100%)]">
            <div class="flex items-start gap-2">
              <div class="mt-0.5 flex-1 break-words text-sm leading-6 text-slate-700">
                <span :class="`inline whitespace-pre-wrap break-words ${item.otherContent?.isDelete === 1 ? 'line-through text-gray-400' : ''}`">
                  {{ item.content }}
                </span>
              </div>
              <button
                  class="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(88,97,254,0.10)] bg-[linear-gradient(135deg,rgba(88,97,254,0.06)_0%,rgba(255,106,162,0.04)_100%)] transition-all duration-200 hover:-translate-y-px hover:border-[rgba(88,97,254,0.16)] hover:bg-[linear-gradient(135deg,rgba(88,97,254,0.10)_0%,rgba(255,106,162,0.06)_100%)]"
                  type="button"
                  @click="emit('translate', item)"
              >
                <img class="h-4 w-4" src="@/assets/images/comment_translate.png" alt="翻译"/>
              </button>
            </div>
          </div>

          <div v-if="item.translationLoading || item.lastTranslation" class="mt-3 flex items-start">
            <div
                :class="[
                'flex w-fit max-w-full items-start gap-1.5 rounded-2xl border px-3 py-2.5 text-sm shadow-[0_4px_12px_rgba(15,23,42,0.04)]',
                item.translationLoading
                  ? 'border-[rgba(88,97,254,0.14)] bg-[linear-gradient(135deg,rgba(88,97,254,0.08)_0%,rgba(255,106,162,0.04)_100%)]'
                  : 'border-[rgba(88,97,254,0.08)] bg-[linear-gradient(135deg,rgba(88,97,254,0.03)_0%,rgba(255,106,162,0.02)_100%)]'
              ]"
            >
              <div class="flex-shrink-0 text-sm font-medium text-slate-500">翻译：</div>
              <div class="flex items-center text-sm leading-6 text-slate-600">
                <template v-if="item.translationLoading">
                  <el-icon class="is-loading mr-1" :size="12" color="#5861FE">
                    <Loading/>
                  </el-icon>
                  <span>翻译中...</span>
                </template>
                <template v-else>
                  <span>{{ item.lastTranslation }}</span>
                </template>
              </div>
            </div>
          </div>

          <div
              v-if="showActions && item.otherContent?.isDelete !== 1"
              class="mt-4 flex flex-wrap items-center gap-2"
          >
            <!-- 操作 -->
            <div
                class="inline-flex items-center rounded-full border cursor-pointer border-[rgba(88,97,254,0.06)] bg-[linear-gradient(135deg,rgba(88,97,254,0.05)_0%,rgba(124,132,255,0.07)_100%)] px-2.5 py-1 text-xs text-[#5861FE] transition-all duration-200 hover:-translate-y-px hover:bg-[linear-gradient(135deg,rgba(88,97,254,0.09)_0%,rgba(255,106,162,0.04)_100%)]"
                @click="emit('reply', item)"
            >
              <svg-icon icon-class="reply_outlined" size="16" color="#5861FE"/>
              <span class="ml-1">回复</span>
            </div>

            <template v-if="resolvedChannelType !== 'instagram'">
              <div
                  v-if="item.otherContent?.isLike === 0"
                  class="inline-flex items-center rounded-full cursor-pointer border border-[rgba(88,97,254,0.06)] bg-[linear-gradient(135deg,rgba(88,97,254,0.05)_0%,rgba(124,132,255,0.07)_100%)] px-2.5 py-1 text-xs text-[#5861FE] transition-all duration-200 hover:-translate-y-px hover:bg-[linear-gradient(135deg,rgba(88,97,254,0.09)_0%,rgba(255,106,162,0.04)_100%)]"
                  @click="emit('like', item)"
              >
                <svg-icon icon-class="like" size="16" color="#5861FE"/>
                <span class="ml-1">点赞</span>
              </div>
              <div
                  v-else
                  class="inline-flex items-center rounded-full border cursor-pointer border-[rgba(148,163,184,0.10)] bg-[rgba(148,163,184,0.08)] px-2.5 py-1 text-xs text-[#7C89A6] transition-all duration-200 hover:-translate-y-px hover:bg-[rgba(148,163,184,0.12)] hover:text-slate-500"
                  @click="emit('unlike', item)"
              >
                <svg-icon icon-class="like" size="16" color="#94A3B8"/>
                <span class="ml-1">已点赞</span>
              </div>
            </template>

            <el-dropdown>
              <div>
                <div class="inline-flex items-center rounded-full border cursor-pointer border-[rgba(88,97,254,0.06)] bg-[linear-gradient(135deg,rgba(88,97,254,0.05)_0%,rgba(124,132,255,0.07)_100%)] px-2.5 py-1 text-xs text-primary transition-all duration-200 hover:-translate-y-px hover:bg-[linear-gradient(135deg,rgba(88,97,254,0.09)_0%,rgba(255,106,162,0.04)_100%)]">
                  <svg-icon icon-class="more" size="16" color="#5861FE"/>
                  <span class="ml-1">更多</span>
                </div>
              </div>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="item.otherContent?.isHidden === 0" @click="emit('hide', item)">隐藏评论</el-dropdown-item>
                  <el-dropdown-item v-else-if="item.otherContent?.isHidden === 1" @click="emit('show', item)">显示评论</el-dropdown-item>
                  <el-dropdown-item @click="emit('delete', item)">删除评论</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </div>

      <!-- 帖子预览 -->
      <div
          class="flex h-full w-52 cursor-pointer items-start gap-3 border-l border-[rgba(88,97,254,0.05)] p-4 transition-colors duration-200 [background-image:radial-gradient(circle_at_top_right,rgba(255,106,162,0.04),transparent_30%),linear-gradient(180deg,rgba(248,249,255,0.9)_0%,rgba(255,255,255,0.96)_100%)] hover:[background-image:radial-gradient(circle_at_top_right,rgba(255,106,162,0.07),transparent_34%),linear-gradient(180deg,rgba(242,244,255,0.94)_0%,rgba(255,255,255,0.98)_100%)]"
          @click="emit('viewPost', item)"
      >
        <div class="overflow-hidden rounded-xl bg-slate-100">
          <el-image :src="staticFileUrl + item.otherContent?.post?.mediaPath" class="h-20 w-20 rounded-xl" fit="cover">
            <template #error>
              <img class="h-20 w-20 object-fill" src="@/assets/images/4d3ea5.jpeg" alt=""/>
            </template>
          </el-image>
        </div>
        <div class="flex h-full min-w-0 flex-1 flex-col">
          <div class="mb-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">帖子预览</div>
          <div class="min-h-16 break-all text-xs leading-5 text-slate-600 line-clamp-4">{{ item.otherContent?.post?.postText }}</div>
          <div class="mt-auto pt-2 text-xs font-medium text-[#5861FE]">查看原帖</div>
        </div>
      </div>
    </div>

    <!-- 回复评论 -->
    <div
        v-else-if="item.otherContent?.isReply === 1"
        class="my-4 overflow-hidden rounded-[20px] border border-[rgba(88,97,254,0.08)] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition-all duration-200 hover:border-[rgba(88,97,254,0.14)] hover:shadow-[0_14px_30px_rgba(88,97,254,0.08)] [background-image:radial-gradient(circle_at_top_left,rgba(88,97,254,0.04),transparent_30%),linear-gradient(180deg,#ffffff_0%,#fcfdff_100%)]"
    >
      <div class="flex flex-1">
        <div class="p-4">
          <el-avatar :src="staticFileUrl + item.channelAvatar">
            <img alt="" class="h-10 w-10 rounded" src="@/assets/images/avatar.png"/>
          </el-avatar>
        </div>
        <div class="w-full p-4 pr-5">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <div class="text-sm font-medium text-slate-800">{{ item.creatorName }}</div>
            <div class="text-xs text-slate-400">{{ timeString }}</div>
            <div class="inline-flex items-center rounded-full border border-[rgba(88,97,254,0.10)] bg-[rgba(88,97,254,0.08)] px-2.5 py-1 text-xs leading-none text-[#5861FE]">
              回复
            </div>
          </div>

          <div class="mt-3 rounded-[18px] border border-[rgba(88,97,254,0.06)] bg-white px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] [background-image:linear-gradient(180deg,rgba(255,106,162,0.018)_0%,rgba(88,97,254,0.04)_100%)]">
            <div class="break-all text-sm leading-6 text-slate-700">{{ item.content }}</div>
          </div>

          <!-- 父评论区 -->
          <div class="mt-4 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-white p-1 shadow-[inset_0_1px_0_rgba(255,255,255,.9)]">
            <div class="flex rounded-[14px] bg-white/80">
              <div class="p-4">
                <el-avatar :src="resolvedCustomerAvatar">
                  <img alt="" class="h-10 w-10 rounded" src="@/assets/images/avatar.png"/>
                </el-avatar>
              </div>
              <div class="flex w-full">
                <div class="flex flex-1 flex-col border-r border-dashed border-slate-200 px-1 py-4">
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <div class="text-sm font-medium text-slate-800">{{ resolvedCustomerDisplayName }}</div>
                    <div class="text-xs text-slate-400">{{ timeString }}</div>
                    <div class="inline-flex items-center rounded-full border border-[rgba(88,97,254,0.08)] bg-[rgba(88,97,254,0.05)] px-2.5 py-1 text-xs leading-none text-[#667085]">
                      原评论
                    </div>
                  </div>

                  <div class="mt-3 rounded-[18px] border border-[rgba(88,97,254,0.06)] bg-white px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] [background-image:linear-gradient(180deg,rgba(88,97,254,0.015)_0%,rgba(124,132,255,0.035)_100%)]">
                    <div class="flex items-start gap-2">
                      <div class="mt-0.5 flex-1 break-words text-sm leading-6 text-slate-700">
                        <span class="inline whitespace-pre-wrap break-words">{{ item.otherContent?.parentCommentText }}</span>
                      </div>
                      <button
                          class="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(88,97,254,0.10)] bg-[linear-gradient(135deg,rgba(88,97,254,0.06)_0%,rgba(255,106,162,0.04)_100%)] transition-all duration-200 hover:-translate-y-px hover:border-[rgba(88,97,254,0.16)] hover:bg-[linear-gradient(135deg,rgba(88,97,254,0.10)_0%,rgba(255,106,162,0.06)_100%)]"
                          type="button"
                          @click="emit('translate', item)"
                      >
                        <img class="h-4 w-4" src="@/assets/images/comment_translate.png" alt="翻译"/>
                      </button>
                    </div>
                  </div>

                  <div v-if="item.translationLoading || item.lastTranslation" class="mt-3 flex items-center">
                    <div
                        :class="[
                        'flex w-fit max-w-full items-start gap-1.5 rounded-2xl border px-3 py-2.5 text-sm shadow-[0_4px_12px_rgba(15,23,42,0.04)]',
                        item.translationLoading
                          ? 'border-[rgba(88,97,254,0.14)] bg-[linear-gradient(135deg,rgba(88,97,254,0.08)_0%,rgba(255,106,162,0.04)_100%)]'
                          : 'border-[rgba(88,97,254,0.08)] bg-[linear-gradient(135deg,rgba(88,97,254,0.03)_0%,rgba(255,106,162,0.02)_100%)]'
                      ]"
                    >
                      <div class="flex-shrink-0 text-sm font-medium text-slate-500">翻译：</div>
                      <div class="flex items-center text-sm leading-6 text-slate-600">
                        <template v-if="item.translationLoading">
                          <el-icon class="is-loading mr-1" :size="12" color="#5861FE">
                            <Loading/>
                          </el-icon>
                          <span>翻译中...</span>
                        </template>
                        <template v-else>
                          <span>{{ item.lastTranslation }}</span>
                        </template>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 帖子预览 -->
                <div
                    class="flex h-full w-[196px] cursor-pointer items-start gap-3 border-l border-[rgba(88,97,254,0.05)] p-4 transition-colors duration-200 [background-image:radial-gradient(circle_at_top_right,rgba(255,106,162,0.04),transparent_30%),linear-gradient(180deg,rgba(248,249,255,0.9)_0%,rgba(255,255,255,0.96)_100%)] hover:[background-image:radial-gradient(circle_at_top_right,rgba(255,106,162,0.07),transparent_34%),linear-gradient(180deg,rgba(242,244,255,0.94)_0%,rgba(255,255,255,0.98)_100%)]"
                    @click="emit('viewPost', item)"
                >
                  <div class="overflow-hidden rounded-xl bg-slate-100">
                    <el-image :src="staticFileUrl + item.otherContent?.post?.mediaPath" class="h-20 w-20 rounded-xl" fit="cover">
                      <template #error>
                        <img class="h-20 w-20 object-fill" src="@/assets/images/4d3ea5.jpeg" alt=""/>
                      </template>
                    </el-image>
                  </div>
                  <div class="flex h-full min-w-0 flex-1 flex-col">
                    <div class="mb-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">帖子预览</div>
                    <div class="min-h-16 break-all text-xs leading-5 text-slate-600 line-clamp-4">{{ item.otherContent?.post?.postText }}</div>
                    <div class="mt-auto pt-2 text-xs font-medium text-[#5861FE]">查看原帖</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue';
import {Loading} from "@element-plus/icons-vue";
import {staticFileUrl} from "@/utils/config.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useCustomerDisplayName} from "@/views/home/hooks/useCustomerDisplayName.js";

const props = defineProps({
  item: {type: Object, required: true},
  customerAvatar: {
    type: String,
    default: '',
  },
  customerDisplayName: {
    type: String,
    default: '',
  },
  channelType: {
    type: String,
    default: '',
  },
  showActions: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits(['reply', 'like', 'unlike', 'hide', 'show', 'delete', 'viewPost', 'translate']);
const sessionStore = useSessionStore();

const timeString = computed(() => props.item.createTime?.split(' ')[1] || '');
const displayCustomerName = useCustomerDisplayName(computed(() => sessionStore.detailInfo), '客户');
const resolvedCustomerAvatar = computed(() => props.customerAvatar || `${staticFileUrl}${sessionStore.detailInfo?.avatar || ''}`)
const resolvedCustomerDisplayName = computed(() => props.customerDisplayName || displayCustomerName.value)
const resolvedChannelType = computed(() => props.channelType || sessionStore.detailInfo?.channelType || '')
</script>

