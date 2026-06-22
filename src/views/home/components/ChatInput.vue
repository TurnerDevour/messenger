<script lang="js" setup>
import EmojiPackage from "@/components/EmojiPackage/EmojiPackage.vue";
import MultiImageUpload from "@/components/ChatMultiImageUpload/index.vue";
import MultiVideoUpload from "@/components/ChatMultiVideoUpload/index.vue";
import MultiFileUpload from "@/components/ChatMultiFileUpload/index.vue";
import AssetsDrawer from "@/views/home/drawer/AssetsDrawer.vue";
import SelectTemplateDrawer from "@/views/home/drawer/SelectTemplateDrawer.vue";
import SendTemplateDialog from "@/views/home/dialog/SendTemplateDialog.vue";
import HumanAgentDialog from "@/views/home/dialog/HumanAgentDialog.vue";
import {WarningFilled} from "@element-plus/icons-vue";
import {useChatInput} from "@/views/home/hooks/useChatInput.js";

const {
  sessionStore,
  tenantAccountStore,
  isSpecialUserMode,
  editableRef,
  displayCustomerName,
  assetsVisible,
  form,
  isSessionActionDisabled,
  isEmojiDisabled,
  isHumanAgentTemplateUser,
  canSendNormalMessage,
  isEditable,
  sendBtnLoading,
  selectTemplateVisible,
  sendTemplateVisible,
  sendTemplateRow,
  humanAgentVisible,
  imageTooltipVisible,
  videoTooltipVisible,
  fileTooltipVisible,
  handleSelectEmoji,
  handleAssets,
  messageInput,
  handleSend,
  handleCloseReferMsg,
  handleSendTranslateChange,
  handleReceiveChange,
  handlePaste,
  handleKeyDown,
  handleToFacebook,
  handleSelectTemplate,
  receiveTemplateRow,
  handleHumanAgent,
} = useChatInput()
</script>

<template>
  <div>
    <!--聊天输入框-->
    <div v-if="sessionStore.detailInfo?.oauthStatus === 1 && sessionStore.detailInfo?.channelAccountsStatus?.messengerStatus === 1" class="relative flex flex-col border-t">
      <!--引用-->
      <el-alert v-if="sessionStore.referenceMsgShow" closable type="info" @close="handleCloseReferMsg">
        <template #default>
          <div class="flex items-center">
            <span class="text-xs pr-2">引用</span>
            <span v-if="sessionStore.referenceMsg.messageDirection === 1"
                  class="max-w-[40vw] text-xs text-gray-400 truncate"
            >
              {{ displayCustomerName }}：
              {{ sessionStore.referenceMsg.contentThumbText }}
            </span>
            <span v-else-if="sessionStore.referenceMsg.messageDirection === 2"
                  class="max-w-[40vw] text-xs text-gray-400 truncate">
              {{ tenantAccountStore.userInfo?.employeeName }}：{{ sessionStore.referenceMsg.contentThumbText }}
            </span>
          </div>
        </template>
      </el-alert>
      <!--表情/图片/文件/视频-->
      <div class="flex items-center justify-between h-12 w-full bg-white border-b">
        <div class="flex items-center justify-between w-full h-full px-4">
          <div class="flex items-center h-full">
            <!--表情-->
            <el-popover
                :disabled="isEmojiDisabled"
                :width="0"
                placement="top-start"
                popper-style="padding: 0"
            >
              <template #reference>
                <div :class="`flex items-center justify-center w-12 h-full ${isEmojiDisabled ? 'cursor-not-allowed text-gray-300' : 'cursor-pointer text-[#424242] hover:text-[#5861fe] hover:bg-[#f5f4fe]'}`">
                  <svg-icon color="currentColor" icon-class="smile" size="22"/>
                </div>
              </template>

              <!--表情包-->
              <emoji-package @selectEmoji="handleSelectEmoji"/>
            </el-popover>

            <!--图片-->
            <el-tooltip v-model:visible="imageTooltipVisible" effect="dark" content="图片" placement="top">
              <div :class="`flex items-center justify-center w-12 h-full ${isSessionActionDisabled ? 'cursor-not-allowed text-gray-300' : 'cursor-pointer text-[#424242] hover:text-[#5861fe] hover:bg-[#f5f4fe]'}`"
                   @mouseenter="imageTooltipVisible = true" @mouseleave="imageTooltipVisible = false"
                   @click="imageTooltipVisible = false">

                <MultiImageUpload :tag-type="form.tagType" :disabled="isSessionActionDisabled"/>
              </div>
            </el-tooltip>

            <!--视频-->
            <el-tooltip v-model:visible="videoTooltipVisible" effect="dark" content="视频" placement="top">
              <div :class="`flex items-center justify-center w-12 h-full ${isSessionActionDisabled ? 'cursor-not-allowed text-gray-300' : 'cursor-pointer text-[#424242] hover:text-[#5861fe] hover:bg-[#f5f4fe]'}`"
                   @mouseenter="videoTooltipVisible = true" @mouseleave="videoTooltipVisible = false"
                   @click="videoTooltipVisible = false">
                <MultiVideoUpload :tag-type="form.tagType" :disabled="isSessionActionDisabled"/>
              </div>
            </el-tooltip>

            <!--文件-->
            <el-tooltip v-model:visible="fileTooltipVisible" effect="dark" content="文件" placement="top">
              <div :class="`flex items-center justify-center w-12 h-full ${isSessionActionDisabled ? 'cursor-not-allowed text-gray-300' : 'cursor-pointer text-[#424242] hover:text-[#5861fe] hover:bg-[#f5f4fe]'}`"
                   @mouseenter="fileTooltipVisible = true" @mouseleave="fileTooltipVisible = false"
                   @click="fileTooltipVisible = false">
                <MultiFileUpload :tag-type="form.tagType" :disabled="isSessionActionDisabled"/>
              </div>
            </el-tooltip>

            <div class="ml-3">
              <!--发送翻译-->
              <el-check-tag :style="`${tenantAccountStore.userInfo?.sendTranslation ? 'background-color:#5861FE;color: #FFFFFF;' : ''}`"
                            :checked="tenantAccountStore.userInfo?.sendTranslation"
                            :disabled="!sessionStore.detailInfo?.id || sessionStore.detailInfo?.oauthStatus !== 1"
                            @change="handleSendTranslateChange">
                发送翻译
              </el-check-tag>
              <!--接收翻译-->
              <el-check-tag class="ml-2"
                            :style="`${tenantAccountStore.userInfo?.receiveTranslation ? 'background-color:#5861FE;color: #FFFFFF;' : ''}`"
                            :checked="tenantAccountStore.userInfo?.receiveTranslation"
                            :disabled="!sessionStore.detailInfo?.id || sessionStore.detailInfo?.oauthStatus !== 1"
                            @change="handleReceiveChange">
                接收翻译
              </el-check-tag>
            </div>
          </div>

          <div class="flex items-center">
            <el-link class="" type="primary" underline="never" @click="handleSelectTemplate">
              <svg-icon icon-class="message_template" color="currentColor" size="18"/>
              <span class="text-xs ml-1">消息模板</span>
            </el-link>
            <el-divider direction="vertical"/>
            <el-link type="primary" underline="never" :disabled="isSessionActionDisabled" @click="handleAssets">
              <svg-icon icon-class="assets" color="currentColor" size="22"/>
              <span class="text-xs">素材库</span>
            </el-link>
          </div>
        </div>
      </div>

      <div class="flex flex-col h-full">
        <!--24小时内-->
        <template v-if="canSendNormalMessage">
          <div ref="editableRef"
               class="input-container p-1 focus:outline-none w-full h-[20vh]"
               :contenteditable="isEditable"
               @input="messageInput"
               @paste="handlePaste"
               @keydown="handleKeyDown">
          </div>

          <div class="flex items-center justify-end w-full px-2 pb-4">
            <el-button
                type="primary"
                :loading="sendBtnLoading"
                :disabled="!sessionStore.detailInfo?.id || sessionStore.detailInfo?.oauthStatus !== 1"
                @click="handleSend"
            >
              <template #icon>
                <div class="w-5 h-5">
                  <img class="w-full h-full" src="@/assets/images/send-message.png" alt="">
                </div>
              </template>
              <div>{{ isSpecialUserMode ? 'Send' : '发送' }}</div>
            </el-button>
          </div>
        </template>

        <template v-else>
          <!-- 仅限于 299 和300 的用户 -->
          <template v-if="isHumanAgentTemplateUser">
            <div class="p-2">
              <div class="p-1 w-full flex flex-col items-center justify-center h-[20vh]">
                <div class="text-sm mb-3 flex flex-col items-center">
                  <div class="mb-1">This conversation has exceeded 24 hours. Please send a message via the human support tag or template.</div>
                  <div>该会话已经超过24小时，请通过人工客服标签或模版发送消息。</div>
                </div>
                <div class="">
                  <el-tooltip
                      class="box-item"
                      effect="light"
                      placement="top-end"
                  >
                    <template #content>
                      <div class="text-xs w-96">
                        <div class="font-bold mb-1">Human Agent</div>
                        <div class="break-words">
                          Used to support for issues that cannot be resolved within the 24 hour standard
                          messaging window,such as resolving issues outside normal business hours or
                          issues requiring more than 24 hours to resolve. This tag can send messages
                          within 7 days of receiving external messages.
                        </div>
                      </div>
                    </template>
                    <el-button size="large" type="primary" @click="handleHumanAgent">
                      <template #default>
                        <div class="flex flex-col items-center">
                          <div class="mb-1">人工客服标签</div>
                          <div class="">HUMAN_AGENT</div>
                        </div>
                      </template>
                    </el-button>
                  </el-tooltip>

                  <el-tooltip
                      class="box-item"
                      effect="light"
                      placement="top-start"
                  >
                    <template #content>
                      <div class="text-xs w-72">
                        <div class="font-bold mb-1">Message template</div>
                        <div class="break-words">
                          Use notification templates to send service notifications, delivery
                          reminders, etc., to users who haven't been contacted for more
                          than 7 days.
                        </div>
                      </div>
                    </template>
                    <el-button size="large" type="primary" @click="handleSelectTemplate">
                      <template #default>
                        <div class="flex flex-col items-center">
                          <div class="mb-1">选择模板</div>
                          <div class="">Message template</div>
                        </div>
                      </template>
                    </el-button>
                  </el-tooltip>
                </div>
              </div>
            </div>
          </template>
          <!-- 其他用户 -->
          <template v-else>
            <div class="p-2">
              <div class="p-1 w-full flex flex-col items-center justify-center h-[20vh]">
                <div class="flex items-center text-sm mb-3">
                  <el-icon :size="18" color="#FAAD14" class="mr-1">
                    <WarningFilled/>
                  </el-icon>
                  <span>该会话已超过7天，请通过</span>
                  <el-link type="primary" underline="never" @click="handleSelectTemplate">消息模板</el-link>
                  <span>发送消息。</span>
                </div>
                <div class="flex items-center text-sm">
                  <span>或您可以前往</span>
                  <el-link type="primary" underline="never" @click="handleToFacebook">FB后台</el-link>
                  <span>进行回复</span>
                </div>
              </div>
            </div>
          </template>
        </template>
      </div>
    </div>

    <div v-else class="flex items-center justify-center h-40 border-t text-gray-400 bg-stone-50 px-5">
      当前社媒帐号【{{ sessionStore.detailInfo?.channelName }}】已被管理员停用，重新启用该帐号后，才能继续回复消息。
    </div>

    <!--素材库-->
    <AssetsDrawer
        :drawer="assetsVisible"
        @update:drawer="assetsVisible = $event"
    />

    <!--选择模板-->
    <SelectTemplateDrawer
        :drawer="selectTemplateVisible"
        @update:drawer="selectTemplateVisible = $event"
        @emitSelectTemplateRow="receiveTemplateRow"
    />

    <!--发送消息模板-->
    <SendTemplateDialog
        :send-template-visible="sendTemplateVisible"
        :row-data="sendTemplateRow"
        @update:send-template-visible="sendTemplateVisible=$event"
    />

    <!--人工客服标签-->
    <HumanAgentDialog
        :human-agent-visible="humanAgentVisible"
        @update:human-agent-visible="humanAgentVisible=$event"
    />
  </div>
</template>

<style scoped lang="scss">
:deep(img) {
  display: inline-flex !important;
  vertical-align: baseline !important;
  outline: none !important;
}

:deep(.el-form-item) {
  margin-bottom: 0;
}

.input-container {
  position: relative;
  flex-grow: 1;
  overflow-y: auto;
  word-break: break-all;
  white-space: pre-wrap;
}

:deep(.el-alert .el-alert__close-btn) {
  margin-top: -6px;
}

:deep(.el-check-tag) {
  font-weight: 400;
  font-size: 12px;
  line-height: 12px;
}

div::-webkit-scrollbar {
  width: 5px;
  cursor: pointer;
}

div::-webkit-scrollbar-thumb {
  background-color: #c6c6c6;
  border-radius: 4px;
  cursor: pointer;
}

div::-webkit-scrollbar-track {
  background-color: #f7f5fa;
}
</style>
