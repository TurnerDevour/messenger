<script setup>
import {MoreFilled} from "@element-plus/icons-vue";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {translateCronyMsg} from "@/api/translate.js";
import {RE_TRANSLATE} from "@/utils/EventConfig.js";
import emitter from "@/hooks/useEventBus.js";
import {revokeMessage} from "@/api/fansMsg.js";
import SelectTextscriptGroup from "@/views/home/dialog/SelectTextscriptGroup.vue";
import SelectDirectoryDialog from "@/views/home/dialog/SelectDirectoryDialog.vue";

const sessionStore = useSessionStore()

const props = defineProps({
  msg: {
    type: Object,
    required: true
  }
})
const emit = defineEmits(['emitUpdateMsg'])

const owner = ref('')

// 引用消息
const handleReferMsg = (item) => {
  console.log(item)
  sessionStore.setReferenceMsg(item)
}

// 多选消息
const handleMultiSelect = (item) => {
  sessionStore.enterMessageMultiSelect(item)
}

//加入话术库 type 1 个人话术库 2 公共话术库
const textscriptGroupVisible = ref(false)
const textscriptContent = ref('')
const handleAddTextscript = async (item, type) => {
  owner.value = type
  textscriptContent.value = item.content
  textscriptGroupVisible.value = true
}

//加入素材库 type 1 个人素材库 2 公共素材库
const selectDirectoryVisible = ref(false)
const msgType = ref('')
const msgPathList = ref('')
const handleAddAsset = (item, type) => {
  console.log(item)
  owner.value = type
  msgType.value = item.otherContent[0].type
  msgPathList.value = item.otherContent
  selectDirectoryVisible.value = true
}

// 撤回消息
const handleRevokeMessage = async (item) => {
  await revokeMessage({
    msgId: item.id
  })
}

// 翻译消息
const handleTranslateMsg = async (item) => {
  if (!item?.id || item.translationLoading) return

  item.translationLoading = true
  try {
    const res = await translateCronyMsg({
      msgId: item.id
    })

    if (res.status === 0) {
      item.translationLoading = false
      item.lastTranslation = res.data.translation
      emitter.emit(RE_TRANSLATE, res.data.detectedLanguages[0])
    }
  } catch (e) {
    console.log(e)
  } finally {
    item.translationLoading = false
  }
}
</script>

<template>
  <div v-if="!msg.loading" :class="['flex','items-end',msg.messageDirection === 1 ? 'ml-3' : 'mr-3']">
    <!--翻译-->
    <div v-if="msg.messageDirection === 1 && ['text','refermsg'].includes(msg.msgType)"
         :class="['w-full flex justify-center mr-3', msg.translationLoading ? 'opacity-50 pointer-events-none' : '']"
         @click="handleTranslateMsg(msg)"
    >
      <el-tooltip
          effect="dark"
          content="翻译"
          placement="top"
      >
        <img class="inline-block w-4 h-4 align-text-bottom cursor-pointer"
             src="@/assets/images/comment_translate.png" alt="翻译"/>
      </el-tooltip>
    </div>
    <el-dropdown size="small" trigger="hover">
      <div class="w-5 h-4 flex items-center justify-center bg-[#f7f5fa]">
        <el-icon :size="16" class="cursor-pointer" color="#c6c6c6">
          <MoreFilled/>
        </el-icon>
      </div>

      <template #dropdown>
        <el-dropdown-menu class="w-full flex flex-col items-center">
          <el-dropdown-item
              v-if="sessionStore.isForwardMessageSelectable(msg)"
              class="w-full flex justify-center"
              @click="handleMultiSelect(msg)"
          >
            多选
          </el-dropdown-item>
          <el-dropdown-item
              v-if="msg.msgType !== 'refermsg' && msg.messageDirection === 1"
              class="w-full flex justify-center"
              @click="handleReferMsg(msg)"
          >
            引用
          </el-dropdown-item>
          <!-- 话术库 -->
          <template v-if="['text','refermsg'].includes(msg.msgType)">
            <el-dropdown-item @click="handleAddTextscript(msg,1)">加入个人话术库</el-dropdown-item>
          </template>
          <template v-else-if="['attachment'].includes(msg.msgType)">
            <el-dropdown-item @click="handleAddAsset(msg,1)">加入个人素材库</el-dropdown-item>
          </template>
        </el-dropdown-menu>
      </template>
    </el-dropdown>

    <!--选择素材分组-->
    <select-directory-dialog
        :dialog-visible="selectDirectoryVisible"
        :msg-type="msgType"
        :msg-path-list="msgPathList"
        :owner="owner"
        @update:dialogVisible="selectDirectoryVisible=$event"
    />

    <!--选择话术分组-->
    <select-textscript-group
        :owner-type="owner"
        :select-textscript-visible="textscriptGroupVisible"
        :textscript-content="textscriptContent"
        @update:selectTextscriptVisible="textscriptGroupVisible=$event"
    />
  </div>
</template>
