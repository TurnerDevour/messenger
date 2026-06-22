<script setup>
import {staticFileUrl} from "@/utils/config.js";
import EmojiPackage from "@/components/EmojiPackage/EmojiPackage.vue";
import {CaretBottom, CaretTop, RemoveFilled} from "@element-plus/icons-vue";
import {ElMessage} from "element-plus";
import {uploadFileApi} from "@/api/fileUpload.js";
import {getFileIcon, getTextAfterUnderscore} from "@/utils/tools.js";
import SelectAssetsDrawer from "@/views/marketing/massSendAndCircularPlan/massSendManagement/drawer/SelectAssetsDrawer.vue";
import {createWelcomeRule, updateWelcomeRule, welcomeRuleDetail} from "@/api/welcomeRule.js";
import useMentionTokenTextarea from "@/hooks/useMentionTokenTextarea.js";

const props = defineProps({
  addOrUpdateRuleVisible: {
    type: Boolean,
    default: false,
  },
  rowData: {
    type: Object,
    default: null,
  }
})

const emit = defineEmits(['update:addOrUpdateRuleVisible', 'refreshData'])

const welcomeRuleContainer = ref()

const createDefaultForm = () => ({
  ruleName: null,
  delayMin: 1,
  delayMax: 5,
  contentList: [
    {
      contentType: 'text',
      contentText: '',
      sortOrder: 1,
    }
  ],
})

const formRef = ref()
const submitLoading = ref(false)
const form = ref(createDefaultForm())

const rules = ref({
  ruleName: [
    {required: true, message: '请输入欢迎语名称', trigger: 'change'},
    {max: 20, message: '欢迎语名称长度不能超过20个字符', trigger: 'change'},
    {
      validator: (rule, value, callback) => {
        if (/\s/.test(value)) {
          callback(new Error('欢迎语名称不能包含空格'))
        } else {
          callback()
        }
      }, trigger: 'change'
    }
  ],
  delayMin: [
    {required: true, message: '请输入延迟最小值', trigger: 'change'},
  ],
  delayMax: [
    {required: true, message: '请输入延迟最大值', trigger: 'change'},
    {
      validator: (_, value, callback) => {
        if (value == null || value === '') {
          callback()
          return
        }

        if (form.value.delayMin != null && Number(value) < Number(form.value.delayMin)) {
          callback(new Error('延迟最大值不能小于最小值'))
          return
        }

        callback()
      },
      trigger: 'change'
    }
  ],
  contentList: [
    {
      validator: (_, value, callback) => {
        if (!Array.isArray(value) || value.length === 0) {
          callback(new Error('请至少添加一条回复内容'))
          return
        }

        const hasEmptyTextContent = value.some(item => item.contentType === 'text' && !item.contentText?.trim())
        if (hasEmptyTextContent) {
          callback(new Error('文本回复内容不能为空'))
          return
        }

        callback()
      },
      trigger: 'change'
    }
  ]
})

const validateContentListField = () => {
  nextTick(() => {
    formRef.value.validateField('contentList')
  })
}

const {
  getMentionHighlightHtml,
  setTextHighlightRef,
  setTextInputRef,
  insertMentionTokenAtCursor,
  handleContentTextInput,
  handleContentTextCompositionStart,
  handleContentTextCompositionEnd,
  handleContentTextKeydown,
} = useMentionTokenTextarea(
  (index) => form.value.contentList[index],
  {
  token: '@对方昵称',
  onValueChange: validateContentListField,
  }
)

const validateDelayField = () => {
  nextTick(() => {
    formRef.value.validateField('delayMax')
  })
}

const normalizeContentSortOrder = () => {
  form.value.contentList = form.value.contentList.map((content, index) => ({
    ...content,
    sortOrder: index + 1,
  })) || []
}

const normalizeContentList = (contentList = []) => {
  if (!Array.isArray(contentList) || contentList.length === 0) {
    return createDefaultForm().contentList
  }

  return contentList.map((item, index) => ({
    ...item,
    contentText: item?.contentText ?? '',
    name: ['file', 'audio'].includes(item?.contentType) ? (item?.name || item?.contentText || '') : item?.name,
    sortOrder: index + 1,
  }))
}

const setFormData = (detail = {}) => {
  form.value = {
    ...createDefaultForm(),
    ...detail,
    contentList: normalizeContentList(detail?.contentList),
  }
}


// 获取欢迎语详情
const getWelcomeRuleDetail = async () => {
  try {
    const res = await welcomeRuleDetail({
      id: props.rowData.id,
    })
    if (res.status === 0) {
      setFormData(res.data)
    }
  } catch (e) {
    console.log(e)
  }
}


//上移
const handleUp = (item) => {
  const index = form.value.contentList.findIndex(content => content.sortOrder === item.sortOrder);
  if (index > 0) {
    [form.value.contentList[index], form.value.contentList[index - 1]] = [form.value.contentList[index - 1], form.value.contentList[index]];
    normalizeContentSortOrder()
  }
}
//下移
const handleDown = (item) => {
  const index = form.value.contentList.findIndex(content => content.sortOrder === item.sortOrder);
  if (index !== -1 && index < form.value.contentList.length - 1) {
    [form.value.contentList[index], form.value.contentList[index + 1]] = [form.value.contentList[index + 1], form.value.contentList[index]];
    normalizeContentSortOrder()
  }
}
//删除当前位置的内容
const handleRemoveMass = (item) => {
  const index = form.value.contentList.findIndex(content => content === item)
  if (index === -1) {
    return
  }

  form.value.contentList.splice(index, 1)

  if (form.value.contentList.length === 0) {
    form.value.contentList.push({
      contentType: 'text',
      contentText: '',
      sortOrder: 1,
    })
  }

  normalizeContentSortOrder()
  validateContentListField()
}
// 选择表情
let emojiVal = ref('')
const handleSelectEmoji = (emoji) => {
  emojiVal.value = emoji.i
}
const handleClickEmoji = (item) => {
  item.contentText += emojiVal.value
  validateContentListField()
}

// 添加文本内容
const handleAddText = () => {
  form.value.contentList.push({
    contentType: 'text',
    contentText: '',
    sortOrder: form.value.contentList.length + 1
  })

  scrollBottom()
  validateContentListField()
}

/*****上传图片******/
// 当超出限制时，执行的钩子函数
const handleImageExceed = () => {
  ElMessage.warning(`只能上传 1 张图片`);
}
// 上传文件改变时的钩子函数
const handleImageUploadChange = async (file) => {
  if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.raw.type)) {
    ElMessage.error('上传图片只能是 JPG、JPEG、PNG 格式!')
    return
  }

  if (file.raw.size > 8 * 1024 * 1024) {
    ElMessage.error('上传图片大小不能超过8MB')
    return
  }

  let res = await uploadFileApi({file: file.raw})
  try {
    form.value.contentList.push({
      contentType: 'image',
      contentText: res.data,
      sortOrder: form.value.contentList.length + 1
    })

    scrollBottom()
    validateContentListField()
  } catch (e) {
    console.log(e)
  }
}

// 从素材中心选择内容
const assetsDrawerVisible = ref(false);
const handleSelectAssets = () => {
  assetsDrawerVisible.value = true
}
const emitSelectAssets = (assets) => {
  let startOrder = form.value.contentList.length + 1
  assets.forEach(asset => {
    form.value.contentList.push({
      contentType: asset.type,
      contentText: asset.filePath,
      name: asset.filePath,
      sortOrder: startOrder++
    });
  });

  normalizeContentSortOrder()

  scrollBottom()
  validateContentListField()
}


const handleRecommend = () => {
  form.value.delayMin = 1
  form.value.delayMax = 5
  validateDelayField()
}

//滚动到底部
const scrollBottom = () => {
  nextTick(() => {
    welcomeRuleContainer.value = document.querySelector('.welcome-container')
    welcomeRuleContainer.value.scroll(0, 10000)
  })
}

const handleClose = () => {
  form.value = createDefaultForm()
  formRef.value.resetFields()
  formRef.value.clearValidate()
  emit('update:addOrUpdateRuleVisible', false)
}

const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (!valid) {
      return
    }

    submitLoading.value = true
    try {
      const payload = {
        ...form.value,
        contentList: normalizeContentList(form.value.contentList),
      }

      const request = props.rowData?.id
          ? await updateWelcomeRule({
            ...payload,
            id: props.rowData.id,
          })
          : await createWelcomeRule(payload)

      const res = await request

      if (res.status === 0) {
        ElMessage.success(props.rowData?.id ? '编辑成功' : '新增成功')
        emit('refreshData')
        handleClose()
      }
    } catch (e) {
      console.log(e)
    } finally {
      submitLoading.value = false
    }
  })
}

watch(() => props.addOrUpdateRuleVisible, (visible) => {
  if (visible) {
    if (props.rowData?.id) {
      getWelcomeRuleDetail()
    } else {
      setFormData()
      nextTick(() => {
        formRef.value.clearValidate()
      })
    }
  }
})

watch(() => form.value.delayMin, () => {
  validateDelayField()
})
</script>

<template>
  <CustomDialog
      :model-value="addOrUpdateRuleVisible"
      :title="props.rowData?.id ? '编辑欢迎语' : '新增欢迎语'"
      width="50%"
      :confirm-loading="submitLoading"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <div class="px-6 py-6 flex gap-8">
      <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-width="140px"
          class="flex-1"
      >
        <el-form-item label="欢迎语名称：" prop="ruleName">
          <el-input
              v-model="form.ruleName"
              placeholder="请输入"
              :maxlength="20"
              show-word-limit
          />
        </el-form-item>

        <el-form-item label="回复延迟（秒）：" required>
          <div class="flex items-center gap-3 w-full">
            <el-form-item prop="delayMin" class="mb-0 flex-1">
              <el-input-number
                  v-model="form.delayMin"
                  :min="1"
                  :max="60"
                  :step="1"
                  controls-position="right"
                  placeholder="最小值"
                  style="width: 100%"
                  @change="validateDelayField"
              />
            </el-form-item>
            <span class="text-gray-400">至</span>
            <el-form-item prop="delayMax" class="mb-0 flex-1">
              <el-input-number
                  v-model="form.delayMax"
                  :min="1"
                  :max="60"
                  :step="1"
                  controls-position="right"
                  placeholder="最大值"
                  style="width: 100%"
                  @change="validateDelayField"
              />
            </el-form-item>
            <span class="text-gray-400">秒</span>
            <el-button plain color="#5861FE" @click="handleRecommend">使用推荐时间</el-button>
          </div>
        </el-form-item>

        <el-form-item label="回复内容：" prop="contentList" required>
          <div class="flex flex-col w-full">
            <el-dropdown size="small" trigger="click">
              <el-button class="mb-2" color="#5861FE">新增</el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="handleAddText">文本</el-dropdown-item>
                  <el-upload
                      action="#"
                      ref="upload"
                      :auto-upload="false"
                      :on-change="handleImageUploadChange"
                      :on-exceed="handleImageExceed"
                      :show-file-list="false"
                      :multiple="false"
                      class="h-full flex items-center"
                  >
                    <el-dropdown-item>本地图片</el-dropdown-item>
                  </el-upload>
                  <el-dropdown-item @click="handleSelectAssets">从素材库选择</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <div class="welcome-container border w-full max-h-56 overflow-y-auto">
              <div v-for="(item,index) in form.contentList" :key="index" class="my-2 mx-2">
                <!--文本内容-->
                <template v-if="item.contentType === 'text'">
                  <div class="flex items-end">
                    <div class="border rounded w-[90%]">
                      <div class=" h-10 flex justify-between items-center px-2">
                        <el-icon :size="22" class="cursor-pointer">
                          <el-popover
                              :width="0"
                              placement="top"
                              popper-style="padding: 0;"
                              trigger="click"
                          >
                            <template #reference>
                              <svg-icon color="#515151" icon-class="smile" size="16"/>
                            </template>
                            <emoji-package @click="handleClickEmoji(item)" @selectEmoji="handleSelectEmoji"/>
                          </el-popover>
                        </el-icon>
                        <el-button
                            link
                            class="ml-2 !px-0 text-xs font-normal"
                            color="#5861FE"
                            @click="insertMentionTokenAtCursor(index)"
                        >
                          [插入对方昵称]
                        </el-button>
                      </div>
                      <div class="">
                        <div class="welcome-textarea-wrapper">
                          <div
                              :ref="el => setTextHighlightRef(el, index)"
                              class="welcome-textarea-highlight"
                              aria-hidden="true"
                              v-html="getMentionHighlightHtml(item.contentText)"
                          />
                          <el-input
                              :ref="el => setTextInputRef(el, index)"
                              v-model="item.contentText"
                              :maxlength="5000"
                              :rows="5"
                              resize="none"
                              show-word-limit
                              type="textarea"
                              class="welcome-textarea-input"
                              @input="handleContentTextInput(item, index)"
                              @compositionstart="handleContentTextCompositionStart(index)"
                              @compositionend="handleContentTextCompositionEnd(index)"
                              @keydown="handleContentTextKeydown($event, item, index)"
                          />
                        </div>
                      </div>
                    </div>
                    <div class="flex flex-col ml-3 flex-shrink-0">
                      <el-link underline="never" :icon="CaretTop" type="info" @click="handleUp(item)">上移</el-link>
                      <el-link underline="never" :icon="CaretBottom" type="info" @click="handleDown(item)">下移</el-link>
                      <el-link underline="never" :icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
                    </div>
                  </div>
                </template>
                <!--图片内容-->
                <template v-if="item.contentType === 'image'">
                  <div class="flex items-end">
                    <div class="">
                      <el-image :src="staticFileUrl + item.contentText" alt="" class="w-20" fit="fill">
                        <template #error>
                          <div class="w-12 h-12 rounded-full bg-zinc-300"></div>
                        </template>
                      </el-image>
                    </div>
                    <div class="flex flex-col ml-3 flex-shrink-0">
                      <el-link underline="never" :icon="CaretTop" type="info" @click="handleUp(item)">上移</el-link>
                      <el-link underline="never" :icon="CaretBottom" type="info" @click="handleDown(item)">下移</el-link>
                      <el-link underline="never" :icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
                    </div>
                  </div>
                </template>
                <!--视频内容-->
                <template v-if="item.contentType === 'video'">
                  <div class="flex items-end">
                    <div class="">
                      <video controls :src="staticFileUrl + item.contentText" class="w-40 object-fill" @contextmenu.prevent/>
                    </div>
                    <div class="flex flex-col ml-3 flex-shrink-0">
                      <el-link underline="never" icon="CaretTop" type="info" @click="handleUp(item)">上移</el-link>
                      <el-link underline="never" icon="CaretBottom" type="info" @click="handleDown(item)">下移</el-link>
                      <el-link underline="never" icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
                    </div>
                  </div>
                </template>
                <!--文件/音频内容-->
                <template v-if="['file','audio'].includes(item.contentType)">
                  <div class="flex items-end">
                    <div class="flex items-end">
                      <el-image :src="getFileIcon(getTextAfterUnderscore(item.name))" class="w-20"/>
                      <div class="ml-1">
                        <div class="mb-1 break-all line-clamp-1 text-xs text-gray-500">
                          {{ getTextAfterUnderscore(item.name) }}
                        </div>
                      </div>
                    </div>
                    <div class="flex flex-col ml-3 flex-shrink-0">
                      <el-link underline="never" :icon="CaretTop" type="info" @click="handleUp(item)">上移</el-link>
                      <el-link underline="never" :icon="CaretBottom" type="info" @click="handleDown(item)">下移</el-link>
                      <el-link underline="never" :icon="RemoveFilled" type="info" @click="handleRemoveMass(item)">删除</el-link>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </el-form-item>
      </el-form>
    </div>
  </CustomDialog>

  <SelectAssetsDrawer
      :assets-drawer-visible="assetsDrawerVisible"
      @update:assets-drawer-visible="assetsDrawerVisible=$event"
      @select-assets="emitSelectAssets"
  />
</template>

<style scoped lang="scss">
.welcome-textarea-wrapper {
  position: relative;
}

.welcome-textarea-highlight {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  padding: 5px 11px 25px;
  color: #303133;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.5;
  pointer-events: none;
}

:deep(.welcome-mention-token) {
  border-radius: 3px;
  background: rgba(88, 97, 254, 0.12);
  box-shadow: 0 0 0 2px rgba(88, 97, 254, 0.12);
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
  color: #5861FE;
}

:deep(.welcome-textarea-input .el-textarea) {
  position: relative;
  z-index: 2;
}

:deep(.welcome-textarea-input .el-textarea__inner) {
  position: relative;
  background: transparent;
  color: transparent;
  caret-color: #303133;
  -webkit-text-fill-color: transparent;
}

:deep(.welcome-textarea-input .el-textarea__inner::selection) {
  background: rgba(88, 97, 254, 0.18);
}

:deep(.welcome-textarea-input .el-input__count) {
  z-index: 3;
}
</style>

