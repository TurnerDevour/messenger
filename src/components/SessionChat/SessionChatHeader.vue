<script setup>
import {Switch} from "@element-plus/icons-vue";
import {getFansDetailById, updateCronyById} from "@/api/fans.js";
import {addOrUpdateSubAccountApi} from "@/api/tenantAccount.js";
import emitter from "@/hooks/useEventBus.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";
import {RE_TRANSLATE} from "@/utils/EventConfig.js";

const props = defineProps({
  displayName: {
    type: String,
    default: '',
  },
  active: {
    type: Boolean,
    default: false,
  },
  reloadKey: {
    type: [String, Number],
    default: '',
  },
  channelId: {
    type: [String, Number],
    default: '',
  },
  channelUserId: {
    type: [String, Number],
    default: '',
  },
  fansType: {
    type: Number,
    default: 1,
  },
  autoTranslateEnabled: {
    type: Boolean,
    default: false,
  },
  setAutoTranslateEnabled: {
    type: Function,
    required: true,
  },
  resetAutoTranslate: {
    type: Function,
    default: null,
  },
  setCronyInfo: {
    type: Function,
    required: true,
  },
  translateBarClass: {
    type: String,
    default: 'flex items-center h-8 px-2 bg-gray-100 rounded-3xl gap-2',
  },
  sourceLabelClass: {
    type: String,
    default: 'text-xs text-[#5861FE]',
  },
  targetLabelClass: {
    type: String,
    default: 'text-xs text-[#5861FE]',
  },
  switchClass: {
    type: String,
    default: 'shrink-0',
  },
  toggleIconClass: {
    type: String,
    default: 'ml-1 cursor-pointer',
  },
})

const tenantAccountStore = useTenantAccountStore()
const translateStore = useTranslateStore()

const sourceLanguages = ref([])
const targetLanguages = ref([])
const currentSourceLanguageKey = ref('')
const currentSourceLanguageLabel = ref('')
const currentTargetLanguageKey = ref('')
const currentTargetLanguageLabel = ref('')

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

const searchSourceLang = ref('')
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

const searchTargetLang = ref('')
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

const getCronyDetail = async () => {
  if (!props.channelId || !props.channelUserId) return

  const res = await getFansDetailById({
    fansType: props.fansType,
    channelId: props.channelId,
    channelUserId: props.channelUserId
  })

  if (res.status === 0) {
    props.setCronyInfo(res.data)
    if (!res.data.nativeLanguage) {
      const autoLang = sourceLanguages.value.find(item => item.langCode === 'auto');
      if (autoLang) {
        currentSourceLanguageKey.value = autoLang.langCode;
        currentSourceLanguageLabel.value = autoLang.langLabel;
      }
      return;
    }

    const nativeLang = sourceLanguages.value.find(item => item.langCode === res.data.nativeLanguage);

    if (nativeLang) {
      currentSourceLanguageKey.value = nativeLang.langCode;
      currentSourceLanguageLabel.value = nativeLang.langLabel;
    }
  }
}

const handleSelectSourceLanguage = async (item) => {
  await updateCronyById({
    channelId: props.channelId,
    channelUserId: props.channelUserId,
    nativeLanguage: item.langCode
  })
  await getCronyDetail()

  currentSourceLanguageKey.value = item.langCode
  currentSourceLanguageLabel.value = item.langLabel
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
    props.resetAutoTranslate?.()
  }

  await tenantAccountStore.getUserInfoStorage()
}

const handleToggleAutoTranslate = () => {
  props.setAutoTranslateEnabled(!props.autoTranslateEnabled)
}

watch([
  () => props.active,
  () => props.reloadKey,
], async ([active]) => {
  if (!active) return
  await getLanguageList()
  await getCronyDetail()
}, {immediate: true})

onMounted(() => {
  emitter.on(RE_TRANSLATE, (data) => {
    const nativeLang = sourceLanguages.value.find(item => item.langCode === data);
    if (nativeLang) {
      currentSourceLanguageKey.value = nativeLang.langCode;
      currentSourceLanguageLabel.value = nativeLang.langLabel;

      handleSelectSourceLanguage(nativeLang)
    }
  })
})

onBeforeUnmount(() => {
  emitter.off(RE_TRANSLATE)
})
</script>

<template>
  <div class="py-1 border-b min-h-10">
    <div class="flex items-center h-full px-5">
      <div class="flex-1">
        <div class="flex items-center">
          <div class="text-sm">
            {{ displayName }}
          </div>
        </div>
      </div>

      <div :class="translateBarClass">
        <span class="text-xs text-gray-400 shrink-0">对方：</span>
        <el-dropdown trigger="click" @visibleChange="handleSourceVisibleChange">
          <span class="flex items-center">
            <span :class="sourceLabelClass">{{ currentSourceLanguageLabel }}</span>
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

        <el-icon size="14" color="#999" :class="switchClass">
          <Switch/>
        </el-icon>

        <span class="text-xs text-gray-400 shrink-0">我方：</span>
        <el-dropdown trigger="click" @visibleChange="handleTargetVisibleChange">
          <span class="flex items-center">
            <span :class="targetLabelClass">{{ currentTargetLanguageLabel }}</span>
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

        <div class="shrink-0">
          <el-tooltip
              effect="dark"
              content="点击后，可以对历史消息进行批量翻译"
              placement="top"
          >
            <svg-icon
                icon-class="auto_translate"
                size="20"
                :color="autoTranslateEnabled ? '#5861FE' : '#999999'"
                :class="toggleIconClass"
                @click="handleToggleAutoTranslate"
            />
          </el-tooltip>
        </div>
      </div>
    </div>
  </div>
</template>

