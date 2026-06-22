<script setup>
import useSessionRequestGuard from "@/hooks/useSessionRequestGuard.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {Edit, Switch} from "@element-plus/icons-vue";
import {updateCronyById} from "@/api/fans.js";
import {getSupportedModels} from "@/api/translate.js";
import {addOrUpdateSubAccountApi} from "@/api/tenantAccount.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";
import {useCanShowRemarkName, useCustomerDisplayName} from "@/views/home/hooks/useCustomerDisplayName.js";
import {useCustomerDetailLoader} from "@/views/home/hooks/useCustomerDetailLoader.js";
import emitter from "@/hooks/useEventBus.js";
import {RE_TRANSLATE} from "@/utils/EventConfig.js";
import {ElMessage} from "element-plus";
import HistoryRecordDrawer from "@/views/home/drawer/HistoryRecordDrawer.vue";
import {useSpecialUserMode} from "@/hooks/useSpecialUserMode.js";

const sessionStore = useSessionStore()
const {begin: beginSessionRequest} = useSessionRequestGuard(sessionStore)
const tenantAccountStore = useTenantAccountStore()
const isSpecialUserMode = useSpecialUserMode(tenantAccountStore)
const translateStore = useTranslateStore()
const {loadCustomerDetail} = useCustomerDetailLoader(sessionStore)

const canShowRemarkName = useCanShowRemarkName()
const displayHeaderName = useCustomerDisplayName(computed(() => sessionStore.detailInfo), '-')

// 是否编辑昵称
const editRef = ref();
let nickNameRemark = ref('')
const isEditNickName = ref(false);
// 编辑备注名称
const handleEdit = () => {
  if (!canShowRemarkName.value) return

  isEditNickName.value = true;
  nickNameRemark.value = sessionStore.detailInfo.remarkName || sessionStore.detailInfo.nickName
  nextTick(() => {
    editRef.value.focus();
  })
}
// 输入框失焦
const handleInputBlur = async () => {
  if (nickNameRemark.value === sessionStore.detailInfo.remarkName) {
    isEditNickName.value = false;
    return false
  }

  let res = await updateCronyById({
    channelId: sessionStore.detailInfo?.channelId,
    channelUserId: sessionStore.detailInfo?.channelUserId,
    remarkName: nickNameRemark.value.trim() || sessionStore.detailInfo.nickName
  })
  if (res.status === 0) {
    sessionStore.detailInfo.remarkName = nickNameRemark.value;
    if (sessionStore.customerInfo && sessionStore.customerInfoSessionKey === sessionStore.getSessionKey()) {
      sessionStore.setCustomerInfo({
        ...sessionStore.customerInfo,
        remarkName: nickNameRemark.value,
      })
    }
  }
  isEditNickName.value = false;
}

// 获取语言列表
const sourceLanguages = ref([]) // 源语言列表
const targetLanguages = ref([]) // 目标语言列表
const currentSourceLanguageKey = ref('') // 当前源语言key
const currentSourceLanguageLabel = ref('') // 当前源语言label
const currentTargetLanguageKey = ref('') // 当前目标语言key
const currentTargetLanguageLabel = ref('') // 当前目标语言label
const getLanguageList = async () => {
  await translateStore.initSupportedLanguages()
  sourceLanguages.value = [...translateStore.formattedSourceLanguages]
  targetLanguages.value = [...translateStore.formattedTargetLanguages]

  targetLanguages.value.forEach(item => {
    if (item.langCode === tenantAccountStore.userInfo?.nativeLanguage) {
      currentTargetLanguageKey.value = item.langCode
      currentTargetLanguageLabel.value = item.langLabel
    }
  })
}

const searchSourceLang = ref('') // 搜索源语言
const handleSearchSourceLang = () => {
  if (searchSourceLang.value) {
    sourceLanguages.value = sourceLanguages.value.filter(item => item.langLabel.includes(searchSourceLang.value));
  } else {
    getLanguageList();
  }
}
const handleSourceVisibleChange = (val) => {
  if (!val) {
    searchSourceLang.value = '';
    getLanguageList();
  }
}
const handleSelectSourceLanguage = async (item) => {
  await updateCronyById({
    channelId: sessionStore.detailInfo?.channelId,
    channelUserId: sessionStore.detailInfo?.channelUserId,
    nativeLanguage: item.langCode
  })

  currentSourceLanguageKey.value = item.langCode
  currentSourceLanguageLabel.value = item.langLabel
  await getCronyDetail({force: true})
}

const searchTargetLang = ref('') // 搜索目标语言
const handleSearchTargetLang = () => {
  if (searchTargetLang.value) {
    targetLanguages.value = targetLanguages.value.filter(item => item.langLabel.includes(searchTargetLang.value));
  } else {
    getLanguageList();
  }
}
const handleTargetVisibleChange = (val) => {
  if (!val) {
    searchTargetLang.value = '';
    getLanguageList();
  }
}
const handleSelectTargetLanguage = async (item) => {
  const previousTargetLanguage = currentTargetLanguageKey.value || tenantAccountStore.userInfo?.nativeLanguage

  const res = await addOrUpdateSubAccountApi({
    id: tenantAccountStore.userInfo?.id,
    nativeLanguage: item.langCode,
  })

  if (res.status !== 0) {
    return
  }

  currentTargetLanguageKey.value = item.langCode
  currentTargetLanguageLabel.value = item.langLabel

  if (item.langCode !== previousTargetLanguage) {
    sessionStore.resetAutoTranslate()
  }

  await tenantAccountStore.getUserInfoStorage()
}

const handleToggleAutoTranslate = () => {
  sessionStore.setAutoTranslateEnabled(!sessionStore.autoTranslateEnabled)
}

// 获取好友详情
const getCronyDetail = async ({force = false} = {}) => {
  const requestGuard = beginSessionRequest('cronyDetail')
  if (!requestGuard.hasSession) {
    return
  }

  try {
    const detail = await loadCustomerDetail({force})

    if (!requestGuard.isCurrent()) {
      return
    }

    if (detail) {
      sessionStore.detailInfo.remarkName = detail.remarkName
      if (!detail.nativeLanguage) {
        const autoLang = sourceLanguages.value.find(item => item.langCode === 'auto');
        if (autoLang) {
          currentSourceLanguageKey.value = autoLang.langCode;
          currentSourceLanguageLabel.value = autoLang.langLabel;
        }
        return;
      }

      const nativeLang = sourceLanguages.value.find(item => item.langCode === detail.nativeLanguage);

      if (nativeLang) {
        currentSourceLanguageKey.value = nativeLang.langCode;
        currentSourceLanguageLabel.value = nativeLang.langLabel;
      }
    }
  } catch (e) {
    console.log(e)
  }
}

// 查询聊天记录
const chatRecordVisible = ref(false)
const queryChatRecord = () => {
  chatRecordVisible.value = true
}

// 机器人托管
const robotVal = ref(true)
const handleRobotValChange = (val) => {
  robotVal.value = val

  if (val) {
    ElMessage.success('Robot hosting has been enabled')
  } else {
    ElMessage.info('Robot hosting has been disabled')
  }
}

// 监听联系人切换
watch(() => sessionStore.detailInfo?.id, async (newValue) => {
  if (newValue) {
    if (!sessionStore.detailInfo) return;

    await getCronyDetail()
  } else {
    sessionStore.setCustomerInfo(null)
  }
})

// 监听联系人备注名称变化
watch(() => sessionStore.detailInfo?.remarkName, (newVal) => {
  if (!sessionStore.detailInfo) return;
  sessionStore.detailInfo.remarkName = newVal
})

watch(canShowRemarkName, (visible) => {
  if (!visible) {
    isEditNickName.value = false
  }
})

onMounted(async () => {
  emitter.on(RE_TRANSLATE, (data) => {
    const nativeLang = sourceLanguages.value.find(item => item.langCode === data);
    if (nativeLang) {
      currentSourceLanguageKey.value = nativeLang.langCode;
      currentSourceLanguageLabel.value = nativeLang.langLabel;

      handleSelectSourceLanguage(nativeLang)
    }
  })

  await getLanguageList()
  // await getLanguageModel()

  if (sessionStore.detailInfo?.id) {
    await getCronyDetail()
  }
})

onBeforeUnmount(() => {
  emitter.off(RE_TRANSLATE)
})

</script>

<template>
  <div class="py-2 border-b min-h-12">
    <div v-if="sessionStore?.detailInfo" class="flex items-center h-full px-5">
      <div class="flex-1" v-if="sessionStore.detailInfo.fansType === 1">
        <template v-if="!isEditNickName || !canShowRemarkName">
          <div class="flex items-center">
            <div class="text-sm">
              {{ displayHeaderName }}
            </div>
            <el-icon v-if="canShowRemarkName" :size="18" class="cursor-pointer ml-3" color="#999" @click="handleEdit">
              <Edit/>
            </el-icon>
          </div>
        </template>
        <template v-else>
          <div class="flex items-center">
            <el-input
                ref="editRef"
                class="w-32"
                v-model="nickNameRemark"
                :maxlength="20"
                @blur="handleInputBlur"
                @keyup.enter="handleInputBlur"
            />
          </div>
        </template>
      </div>

      <div v-if="isSpecialUserMode" class="flex items-center mr-4 h-full">
        <div>
          <svg-icon icon-class="robot" size="22" color="#999"/>
        </div>
        <div class="flex items-center text-sm mx-2">Robot hosting：</div>
        <div class="flex items-center">
          <el-switch
              v-model="robotVal"
              @change="handleRobotValChange"
              style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
          />
        </div>
      </div>

      <div class="flex-1" v-if="sessionStore.detailInfo.fansType === 3">
        <div class="flex items-center">
          <div class="text-sm">
            与 “{{ displayHeaderName }}” 的帖子评论
          </div>
        </div>
      </div>

      <!--翻译-->
      <div class="flex items-center justify-between h-8 px-2 bg-gray-100 rounded-3xl">
        <span class="text-xs text-gray-400">对方：</span>
        <el-dropdown trigger="click" @visibleChange="handleSourceVisibleChange">
          <span class="flex items-center">
            <span class="text-xs text-[#5861FE]">{{ currentSourceLanguageLabel }}</span>
          </span>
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

        <el-icon size="14" color="#999" class="mx-2">
          <Switch/>
        </el-icon>

        <span class="text-xs text-gray-400">我方：</span>
        <el-dropdown trigger="click" @visibleChange="handleTargetVisibleChange">
          <span class="flex items-center">
            <span class="text-xs text-[#5861FE]">{{ currentTargetLanguageLabel }}</span>
          </span>
          <template #dropdown>
            <el-input class="py-2 px-3" v-model="searchTargetLang" placeholder="请输入" @input="handleSearchTargetLang"/>
            <el-dropdown-menu class="max-h-64 overflow-y-auto">
              <el-dropdown-item
                  v-for="item in targetLanguages"
                  :key="item.langCode"
                  @click="handleSelectTargetLanguage(item)"
              >
                {{ item.langLabel }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <!--自动翻译图标-->
        <div class="">
          <el-tooltip
              effect="dark"
              content="点击后，可以对历史消息进行批量翻译"
              placement="top"
          >
            <svg-icon
                icon-class="auto_translate"
                size="20"
                :color="sessionStore.autoTranslateEnabled ? '#5861FE' : '#999999'"
                class="ml-2 cursor-pointer"
                @click="handleToggleAutoTranslate"
            />
          </el-tooltip>
        </div>
      </div>

      <!--客服台查询聊天记录-->
      <img
          class="w-5 h-5 cursor-pointer ml-5"
          src="@/assets/images/queryChatRecord.png"
          alt="查询聊天记录"
          @click="queryChatRecord"
      />
    </div>

    <HistoryRecordDrawer
        :drawer="chatRecordVisible"
        @update:drawer="chatRecordVisible=$event"
    />
  </div>
</template>
