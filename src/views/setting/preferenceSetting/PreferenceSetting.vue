<script setup>
import {useUserConfigStore} from "@/store/modules/useUserConfigStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";
import {updateDefaultFansLanguageApi, updateFansNativeLanguageApi} from "@/api/tenantAccount.js";
import {ElMessage} from "element-plus";

const tenantAccountStore = useTenantAccountStore()
const translateStore = useTranslateStore()
const userConfigStore = useUserConfigStore();

const handleRemindVoiceOpenChange = (val) => {
  userConfigStore.setIsRemindVoiceOpen(val)
}

const sourceLanguages = ref([])
const targetLanguages = ref([])
const fansNativeLanguage = ref(null) // 指定语言
const defaultFansNativeLanguage = ref(null) // 语言自动识别失败时，默认翻译成的语言

const fansNativeLanguageLabel = computed(() => {
  const selectedOption = sourceLanguages.value.find(option => option.langCode === fansNativeLanguage.value);
  return selectedOption ? selectedOption.langLabel : (fansNativeLanguage.value === 'auto' ? '检测语言' : '');
})

const defaultNativeLanguageLabel = computed(() => {
  const selectedOption = targetLanguages.value.find(option => option.langCode === defaultFansNativeLanguage.value);
  return selectedOption ? selectedOption.langLabel : '英语';
})

const getLanguageList = async () => {
  try {
    await translateStore.initSupportedLanguages()
    sourceLanguages.value = [...translateStore.formattedSourceLanguages]
    targetLanguages.value = [...translateStore.formattedTargetLanguages]

    defaultFansNativeLanguage.value = tenantAccountStore.userInfo?.defaultFansNativeLanguage || 'en'
    fansNativeLanguage.value = tenantAccountStore.userInfo?.fansNativeLanguage || 'auto'
  } catch (e) {
    console.log(e)
  }
}

// 修改语言
const updateFansNativeLanguage = async (silent = false) => {
  try {
    const res = await updateFansNativeLanguageApi({
      language: fansNativeLanguage.value
    })
    if (res.status === 0 && !silent) {
      ElMessage.success('修改成功')
    }
    await tenantAccountStore.getUserInfoStorage()
  } catch (e) {
    console.log(e)
  }
}

// 修改默认语言
const updateDefaultFansNativeLanguage = async (silent = false) => {
  try {
    const res = await updateDefaultFansLanguageApi({
      language: defaultFansNativeLanguage.value
    })

    if (res.status === 0 && !silent) {
      ElMessage.success('修改成功')
    }
    await tenantAccountStore.getUserInfoStorage()
  } catch (e) {
    console.log(e)
  }
}

const handleFansNativeLanguageChange = async (val) => {
  if (val === 'auto') {
    defaultFansNativeLanguage.value = 'en'
    await updateFansNativeLanguage(true)
    await updateDefaultFansNativeLanguage(true)
    ElMessage.success('修改成功')
  } else {
    await updateFansNativeLanguage()
  }
}

const handleDefaultFansNativeLanguageChange = (val) => {
  updateDefaultFansNativeLanguage()
}

onMounted(() => {
  getLanguageList()
})
</script>

<template>
  <div class="py-6 px-5">
    <el-form label-position="right" label-width="140px">
      <el-form-item label="消息提示音：">
        <div class="flex flex-col">
          <el-switch
              v-model="userConfigStore.isRemindVoiceOpen"
              inline-prompt
              active-text="开启"
              inactive-text="关闭"
              style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
              @change="handleRemindVoiceOpenChange"
              size="large"
          />

          <div class="text-gray-400">开启后，有新消息来时会有声音提示。</div>
        </div>
      </el-form-item>

      <el-form-item label="客户默认语言：">
        <div class="flex flex-col">
          <div class="flex items-center">
            <el-select
                v-model="fansNativeLanguage"
                placeholder="请选择"
                size="large"
                style="width: 200px"
                filterable
                @change="handleFansNativeLanguageChange"
            >
              <el-option
                  v-for="item in sourceLanguages"
                  :label="item.langLabel"
                  :value="item.langCode"
              />
            </el-select>
            <template v-if="fansNativeLanguage === 'auto'">
              <span class="text-gray-400 space-x-1">，若识别失败则默认翻译为：</span>
              <el-select
                  v-model="defaultFansNativeLanguage"
                  placeholder="请选择"
                  size="large"
                  style="width: 200px"
                  filterable
                  @change="handleDefaultFansNativeLanguageChange"
              >
                <el-option
                    v-for="item in targetLanguages"
                    :label="item.langLabel"
                    :value="item.langCode"
                />
              </el-select>
            </template>
          </div>
          <div class="text-gray-400">
            <span v-if="fansNativeLanguage !== 'auto'">当有新客户发送消息时，会自动翻译成{{ fansNativeLanguageLabel }}</span>
            <span v-else>当有新客户发送消息时，会自动识别客户语言。当翻译自动识别失败时，将翻译成{{ defaultNativeLanguageLabel }}。</span>
          </div>
        </div>
      </el-form-item>
    </el-form>
  </div>
</template>