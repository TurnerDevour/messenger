<script setup>
import {getPlatformTemplateDetail} from "@/api/template.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import PhonePreview from "@/components/PhonePreview/PhonePreview.vue";
import {specialContext} from "@/utils/tools.js";
import {ArrowDown} from "@element-plus/icons-vue";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {ElMessage} from "element-plus";
import {sendTemplateMsg, translateText} from "@/api/fansMsg.js";
import emitter from "@/hooks/useEventBus.js";
import {SEND_FAIL, SEND_NEW_MSG, SEND_SUCCESS} from "@/utils/EventConfig.js";
import {createMessageContent} from "@/utils/createMessage.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";

const tenantAccountStore = useTenantAccountStore();
const translateStore = useTranslateStore()
const sessionStore = useSessionStore()
const {tableHeight} = useTableHeight();
const props = defineProps({
  sendTemplateVisible: Boolean,
  rowData: Object,
})


const emit = defineEmits(['update:sendTemplateVisible']);

const bottomTip = ref('提示：如需修改图片、跳转/按钮、标题，可复制并创建一个新模块；')
watch(() => props.sendTemplateVisible, (newValue) => {
  if (newValue) {
    if (props.rowData) {
      getTemplateInfo()
    }

    getLanguageList()
  }
})

const formRef = ref()
const form = ref({
  title: null,
  category: null,
  templateType: null,
  componentsJson: null,
  message: null,
})

const validateMessage = (rule, value, callback) => {
  if (!value) {
    return callback(new Error('请输入发送内容'))
  }
  if (value.length > 1024) {
    return callback(new Error('最多输入1024个字符'))
  }
  callback()
}

const rules = ref({
  message: [
    {required: true, validator: validateMessage, trigger: ['blur', 'change']},
  ]
})

// 获取模板详情
const templateInfo = ref({})
const getTemplateInfo = async () => {
  try {
    const res = await getPlatformTemplateDetail(props.rowData?.id)
    if (res.status === 0) {
      templateInfo.value = res.data
      if (res.data?.componentsJson) {
        templateInfo.value.componentsJson = JSON.parse(res.data.componentsJson)
      }
    }
  } catch (e) {
    console.log(e)
  }
}

const sourceLanguages = ref([]) // 源语言列表
const allSourceLanguages = ref([]) // 所有源语言列表
const curSourceLangKey = ref('') // 当前源语言key
const curSourceLangLabel = ref('') // 当前源语言label
const getLanguageList = async () => {
  await translateStore.initSupportedLanguages()

  allSourceLanguages.value = [...translateStore.formattedSourceLanguages]
  sourceLanguages.value = [...allSourceLanguages.value]

  if (!sessionStore.customerInfo?.nativeLanguage) {
    const autoLang = sourceLanguages.value.find(item => item.langCode === 'auto');
    if (autoLang) {
      curSourceLangKey.value = autoLang.langCode;
      curSourceLangLabel.value = autoLang.langLabel;
    }
    return;
  }

  const nativeLang = sourceLanguages.value.find(item => item.langCode === sessionStore.customerInfo?.nativeLanguage);

  if (nativeLang) {
    curSourceLangKey.value = nativeLang.langCode;
    curSourceLangLabel.value = nativeLang.langLabel;
  }
}
const searchSourceLang = ref('') // 搜索源语言
const handleSearchSourceLang = () => {
  if (searchSourceLang.value) {
    sourceLanguages.value = allSourceLanguages.value.filter(item => item.langLabel.includes(searchSourceLang.value));
  } else {
    sourceLanguages.value = allSourceLanguages.value
  }
}
const handleSourceVisibleChange = (val) => {
  if (!val) {
    searchSourceLang.value = '';
    sourceLanguages.value = allSourceLanguages.value
  }
}
const handleSelectSourceLanguage = (item) => {
  curSourceLangKey.value = item.langCode
  curSourceLangLabel.value = item.langLabel
}


const handleContentChange = () => {
  if (form.value.message) {
    form.value.message = specialContext(form.value.message)
  }
}
// 翻译
const handleTranslate = () => {
  if (!curSourceLangKey.value) {
    ElMessage.error('请选择源语言后再翻译')
    return;
  }
  formRef.value.validateField('message', async (valid) => {
    if (valid) {
      try {
        const res = await translateText({
          text: form.value.message,
          targetLanguage: curSourceLangKey.value,
        })
        if (res.status === 0) {
          console.log(res.data)
          form.value.message = res.data.translation
        }
      } catch (e) {
        console.log(e)
        ElMessage.error('翻译失败，请稍后再试')
      }
    }
  })
}

// 关闭弹窗
const handleClose = () => {
  formRef.value.resetFields()
  emit('update:sendTemplateVisible', false);
}

// 发送模板消息
const submitLoading = ref(false)
const handleConfirm = () => {
  formRef.value.validateField('message', async (valid) => {
    if (valid) {
      const otherContent = {
        type: 'template',
        platformTemplateId: templateInfo.value.id,
        cta: templateInfo.value.componentsJson?.buttons || [],
        title: templateInfo.value.componentsJson?.graphicTitle || null,
        mediaUrl: templateInfo.value.componentsJson?.imagePath || null,
        subtitle: `${templateInfo.value.componentsJson?.bodyHeader}${form.value.message}${templateInfo.value.componentsJson?.bodyFooter}`,
      }
      const messageContent = createMessageContent({
        tenantAccountStore,
        sessionStore,
        content: null,
        msgType: "attachment",
        otherContent: otherContent
      })

      submitLoading.value = true
      try {
        const res = await sendTemplateMsg({
          channelId: sessionStore.detailInfo?.channelId,
          channelUserId: sessionStore.detailInfo?.channelUserId,
          content: form.value.message,
          platformTemplateId: templateInfo.value?.id
        })

        emitter.emit(SEND_NEW_MSG, messageContent)

        if (res.status === 0) {
          emitter.emit(SEND_SUCCESS);
        } else {
          emitter.emit(SEND_FAIL);
        }

        submitLoading.value = false
        handleClose();
      } catch (e) {
        submitLoading.value = false
        console.log(e)
      }
    }
  })
}

const dialogHeight = computed(() => `${Math.max(tableHeight.value - 280, 420)}px`)
</script>

<template>
  <CustomDialog
      title="发送模板消息"
      :model-value="sendTemplateVisible"
      :show-footer="true"
      :show-header="true"
      :destroy-on-close="true"
      :height="dialogHeight"
      :confirm-loading="submitLoading"
      width="70%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <div class="flex py-4 px-8">
      <div class="w-2/3">
        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" label-width="100px">
          <el-form-item label="发送内容：" prop="message">
            <div style="width: 600px">
              <el-input
                  style="width: 100%"
                  type="textarea"
                  :rows="19"
                  resize="none"
                  :maxlength="1024"
                  show-word-limit
                  v-model="form.message"
                  @input="handleContentChange"
              />
              <div class="flex justify-between items-center px-3 py-1" style="background-color: #f5f7fa; border: 1px solid #dcdfe6; border-top: none; border-bottom-left-radius: 4px; border-bottom-right-radius: 4px;">
                <div class="flex items-center justify-between h-8 bg-gray-100 rounded-3xl">
                  <svg-icon icon-class="fanyi" size="18"/>
                  <span class="text-xs text-gray-400 ml-2">对方说</span>
                  <el-dropdown trigger="click" @visibleChange="handleSourceVisibleChange">
                    <div class="flex items-center">
                      <span class="text-xs text-[#5861FE]">{{ curSourceLangLabel }}</span>
                      <el-icon class="">
                        <arrow-down/>
                      </el-icon>
                    </div>
                    <template #dropdown>
                      <el-input class="py-2 px-3" v-model="searchSourceLang" placeholder="请输入" @input="handleSearchSourceLang"/>
                      <el-dropdown-menu class="max-h-64 overflow-y-auto">
                        <el-dropdown-item
                            v-for="item in sourceLanguages"
                            :key="item.langCode"
                            @click="handleSelectSourceLanguage(item)"
                        >
                          {{ item.langLabel }}
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
                <el-button size="small" plain @click="handleTranslate">翻译</el-button>
              </div>
            </div>
          </el-form-item>
        </el-form>
      </div>
      <div class="w-1/3 ml-5">
        <PhonePreview
            :templateType="templateInfo.templateType"
            :message-graphic-title="templateInfo.componentsJson?.graphicTitle"
            :message-image-path="templateInfo.componentsJson?.imagePath"
            :message-header="templateInfo.componentsJson?.bodyHeader"
            :message-content="form.message"
            :message-tip="templateInfo.componentsJson?.bodyFooter"
            :message-button-list="templateInfo.componentsJson?.buttons"
            :bottomTip="bottomTip"
        />
      </div>
    </div>
  </CustomDialog>
</template>