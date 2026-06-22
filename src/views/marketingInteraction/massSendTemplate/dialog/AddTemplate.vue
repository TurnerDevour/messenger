<script setup>
import {formatLanguages, specialContext} from "@/utils/tools.js";
import {ElMessage} from "element-plus";
import PhonePreview from "@/components/PhonePreview/PhonePreview.vue";
import {addPlatformTemplate, getPlatformTemplateDetail, getRecommendPhrase} from "@/api/template.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import {uploadFileApi} from "@/api/fileUpload.js";
import {Plus} from "@element-plus/icons-vue";

const {tableHeight} = useTableHeight();

const props = defineProps({
  rowData: Object,
  langList: Object,
  addTemplateVisible: Boolean,
})

const emits = defineEmits(["update:addTemplateVisible", "refreshList"]);

let messageContent = ''
watch(() => props.addTemplateVisible, (newValue) => {
  if (newValue) {
    messageContent = '[示例] 告别卡顿，开启高效创作！这款新品手提电脑搭载最新酷睿处理器与高刷全面屏，无论多任务处理还是创意设计，都能流畅运行。立即点击下方链接了解详情，让生产力即刻起飞！'

    getRecommend()

    if (props.rowData) {
      getTemplateInfo()
    }
  }
})

const formateLangList = computed(() => {
  return formatLanguages(props.langList?.targetLanguages)
})

const formRef = ref();
const form = ref({
  title: null,
  category: 'UTILITY',
  language: 'en',
  templateType: 1, //1-纯文字, 2-图文等，默认1
  componentsJson: {
    bodyHeader: null,
    bodyFooter: null,
    imagePath: null,
    graphicTitle: null,
    buttons: []
  }
})
const rules = ref({
  title: [
    {required: true, message: '请输入模板标题', trigger: 'blur'},
    {min: 1, max: 20, message: '长度请控制在 1-20 字', trigger: 'change'}
  ],
  templateType: [
    {required: true, message: '请选择模板类型', trigger: 'change'}
  ],
  language: [
    {required: true, message: '请选择语言', trigger: 'change'}
  ],
  'componentsJson.bodyHeader': [
    {max: 50, message: '开头长度请控制在 50 字以内', trigger: 'change'}
  ],
  'componentsJson.bodyFooter': [
    {required: true, message: '结尾不能为空', trigger: 'blur'},
    {max: 100, message: '结尾长度请控制在 100 字以内', trigger: 'change'}
  ],
  'componentsJson.graphicTitle': [
    {required: true, message: '请输入图片标题', trigger: ['blur', 'change']},
    {max: 100, message: '图片标题长度请控制在 100 字以内', trigger: 'change'}
  ],
  'componentsJson.imagePath': [
    {required: true, message: '请上传图片', trigger: 'change'}
  ]
})

// 获取模板详情
const templateInfo = ref(null)
const getTemplateInfo = async () => {
  try {
    const res = await getPlatformTemplateDetail(props.rowData?.id)
    if (res.status === 0) {
      templateInfo.value = res.data
      if (res.data?.componentsJson) {
        templateInfo.value.componentsJson = JSON.parse(res.data.componentsJson)
      }
      form.value.title = templateInfo.value.title
      form.value.category = templateInfo.value.category
      form.value.language = templateInfo.value.language
      form.value.templateType = templateInfo.value.templateType
      form.value.componentsJson = templateInfo.value.componentsJson
    }
  } catch (e) {
    console.log(e)
  }
}

// 获取推荐话术短句
const recommendPhrase = ref([])
const getRecommend = async () => {
  try {
    const res = await getRecommendPhrase({
      pageNum: 1,
      pageSize: 9999,
    })
    if (res.status === 0) {
      recommendPhrase.value = res.data.records
      if (recommendPhrase.value.length > 0) {
        form.value.componentsJson.bodyFooter = recommendPhrase.value[0].phrase
      }
    }
  } catch (e) {
    console.log()
  }
}

// 随机切换结尾话术
const handleChangeFooter = () => {
  if (recommendPhrase.value && recommendPhrase.value.length > 0) {
    const currentFooter = form.value.componentsJson.bodyFooter

    const candidates = recommendPhrase.value.filter(item => item.phrase !== currentFooter)

    if (candidates.length === 0) {
      if (recommendPhrase.value.length > 1) {
        const randomIndex = Math.floor(Math.random() * recommendPhrase.value.length)
        form.value.componentsJson.bodyFooter = recommendPhrase.value[randomIndex].phrase
      } else {
        ElMessage.info('暂无更多推荐话术')
      }
      return
    }

    const randomIndex = Math.floor(Math.random() * candidates.length)
    const selectedPhrase = candidates[randomIndex]

    if (selectedPhrase && selectedPhrase.phrase) {
      form.value.componentsJson.bodyFooter = selectedPhrase.phrase
    }
  } else {
    ElMessage.warning('暂无推荐话术')
  }
}

// 切换模板类型
const handleTemplateTypeChange = () => {
  form.value.componentsJson = {
    bodyHeader: null,
    bodyFooter: null,
    imagePath: null,
    graphicTitle: null,
    buttons: []
  }
  if (recommendPhrase.value && recommendPhrase.value.length > 0) {
    form.value.componentsJson.bodyFooter = recommendPhrase.value[0].phrase
  }
  formRef.value.clearValidate()
}

/* 前置校验：仅允许JPG、PNG且小于8MB */
const beforeUpload = (file) => {
  const isJPGorPNG = file.type === 'image/jpeg' || file.type === 'image/png';
  const isLt4M = file.size / 1024 / 1024 < 4;
  if (!isJPGorPNG) {
    ElMessage.error('仅支持上传jpg/jpeg/png格式文件');
  }
  if (!isLt4M) {
    ElMessage.error('上传图片大小不能超过 4MB!');
  }
  return isJPGorPNG && isLt4M;
};

/* 自定义上传函数 */
const handleUpload = async (option) => {
  const formData = new FormData();
  formData.append('file', option.file);
  try {
    const res = await uploadFileApi(formData);
    if (res.status === 0) {
      form.value.componentsJson.imagePath = res.data;
      option.onSuccess(res, option.file);
      formRef.value.validateField('componentsJson.imagePath')
    } else {
      option.onError(new Error('上传失败'));
    }
  } catch (error) {
    option.onError(error);
  }
};

const removeButton = (item) => {
  const index = form.value.componentsJson.buttons.indexOf(item)
  if (index > -1) {
    form.value.componentsJson.buttons.splice(index, 1)
  }
}

const handleAddButton = () => {
  if (form.value.componentsJson.buttons.length >= 3) {
    ElMessage.error('最多只能添加3个按钮')
    return
  }
  form.value.componentsJson.buttons.push({
    type: 'URL',
    text: '',
    url: ''
  })
}

const handleButtonTextChange = (row) => {
  if (row.text) {
    row.text = specialContext(row.text)
  }
}


const handleClose = () => {
  form.value = {
    title: null,
    category: 'UTILITY',
    language: 'en',
    templateType: 1, //1-纯文字, 2-图文等，默认1
    componentsJson: {
      bodyHeader: null,
      bodyFooter: null,
      imagePath: null,
      graphicTitle: null,
      buttons: []
    }
  }
  recommendPhrase.value = []
  formRef.value.resetFields()
  emits('update:addTemplateVisible', false)
}

const confirmLoading = ref(false)
const dialogHeight = computed(() => `${Math.max(tableHeight.value - 280, 420)}px`)
const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const res = await addPlatformTemplate(form.value)
        if (res.status === 0) {
          ElMessage.success('新增模板成功')
          handleClose()
          emits('refreshList')
        }
      } catch (e) {
        console.log(e)
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="addTemplateVisible"
      :confirm-loading="confirmLoading"
      :append-to-body="true"
      title="新增模板"
      width="75%"
      :height="dialogHeight"
      @close="handleClose"
      @confirm="handleConfirm"
      destroy-on-close
  >
    <div class="flex p-4">
      <el-form class="w-2/3" ref="formRef" :model="form" :rules="rules">
        <el-row :gutter="24">
          <el-col :span="12">
            <el-form-item label="模板名称：" prop="title">
              <el-input v-model="form.title" placeholder="请输入模板标题" clearable/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="语言：" prop="language">
              <el-select v-model="form.language" placeholder="请选择语言">
                <el-option
                    v-for="(item, index) in formateLangList"
                    :key="index"
                    :label="item.langLabel"
                    :value="item.langCode"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="24">
          <el-col :span="24">
            <el-form-item label="模板类型：" prop="templateType">
              <el-radio-group v-model="form.templateType" @change="handleTemplateTypeChange">
                <el-radio :value="1">纯文本 (支持链接)</el-radio>
                <el-radio :value="2">图文 (支持链接)</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="24">
          <el-col :span="24">
            <el-form-item label="群发内容：" required label-position="top">
              <div class="border-dashed border rounded p-4 w-full">
                <!--图片标题-->
                <el-form-item v-if="form.templateType === 2" prop="componentsJson.graphicTitle" label="标题：" label-width="65px" class="graphic-title-form-item">
                  <div class="flex items-center w-full mb-3">
                    <el-input
                        v-model="form.componentsJson.graphicTitle"
                        placeholder="请输入图片标题"
                        :maxlength="100"
                        clearable
                    />
                  </div>
                </el-form-item>
                <!--开头-->
                <el-form-item label="开头：" prop="componentsJson.bodyHeader" label-width="60px">
                  <div class="flex items-center w-full">
                    <el-input
                        v-model="form.componentsJson.bodyHeader"
                        placeholder="建议空白不填写"
                        :maxlength="100"
                        clearable
                    />
                  </div>
                </el-form-item>
                <!--主体-->
                <el-form-item label="主体：" label-width="60px" class="my-2">
                  <span>群发时再填写，可自行发挥💡💡</span>
                </el-form-item>
                <!--结尾-->
                <el-form-item label="结尾：" label-width="60px">
                  <div class="flex items-start w-full mb-3">
                    <el-form-item prop="componentsJson.bodyFooter" class="w-full mb-0">
                      <div class="relative w-full">
                        <el-input
                            style="width: 100%;"
                            ref="remarkRef"
                            type="textarea"
                            v-model="form.componentsJson.bodyFooter"
                            :rows="5"
                            placeholder="请输入内容"
                            resize="none"
                            :maxlength="100"
                            clearable
                        />

                        <div class="absolute bottom-0 right-4" @click="handleChangeFooter">
                          <span class="text-xs cursor-pointer text-primary">换一个</span>
                        </div>
                      </div>
                    </el-form-item>
                  </div>
                </el-form-item>
                <!--图片-->
                <el-form-item class="mt-3" label="图片：" v-if="form.templateType === 2" prop="componentsJson.imagePath" label-width="65px">
                  <div class="flex items-center">
                    <el-upload
                        action="#"
                        ref="upload"
                        :http-request="handleUpload"
                        :before-upload="beforeUpload"
                        :show-file-list="false"
                        :multiple="false"
                        class="h-full -mt-0.5"
                    >
                      <el-button plain color="#5861FE">选择图片</el-button>
                      <template #tip>
                        <div class="el-upload__tip">
                          <span>仅支持上传jpg/jpeg/png格式文件，单个文件不能超过 4MB，长方形尺寸（宽高比 2:1）显示效果更佳。</span>
                        </div>
                      </template>
                    </el-upload>
                  </div>
                </el-form-item>
              </div>

              <!--按钮-->
              <div class="w-full">
                <el-form-item>
                  <el-table
                      class="buttons-table"
                      :data="form.componentsJson.buttons"
                      border
                      style="width: 100%;margin-top: 20px;"
                  >
                    <el-table-column prop="text" align="center" label="按钮名称" width="150">
                      <template #default="{row, $index}">
                        <el-form-item
                            :prop="'componentsJson.buttons.' + $index + '.text'"
                            :rules="{ required: true, message: '请输入按钮名称', trigger: 'change' }"
                            class="mb-0"
                        >
                          <el-input v-model="row.text" :maxlength="20" placeholder="请输入按钮名称" @input="handleButtonTextChange(row)" clearable/>
                        </el-form-item>
                      </template>
                    </el-table-column>

                    <el-table-column prop="url" align="center" label="跳转链接">
                      <template #default="{row, $index}">
                        <el-form-item
                            :prop="'componentsJson.buttons.' + $index + '.url'"
                            :rules="{ required: true, message: '请输入跳转链接', trigger: 'change' }"
                            class="mb-0"
                        >
                          <el-input v-model="row.url" placeholder="请输入跳转链接" clearable/>
                        </el-form-item>
                      </template>
                    </el-table-column>

                    <el-table-column align="center" label="操作" width="80">
                      <template #default="{row}">
                        <el-link type="primary" underline="never" @click="removeButton(row)">删除</el-link>
                      </template>
                    </el-table-column>

                    <template #append>
                      <!-- 在表格最后一行新增一条数据的按钮 -->
                      <div class="w-full flex justify-center border-t" @click="handleAddButton">
                        <el-link type="primary" underline="never" :icon="Plus" class="w-full">
                          按钮/链接
                        </el-link>
                      </div>
                    </template>
                  </el-table>
                </el-form-item>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <div class="w-1/3 ml-5">
        <PhonePreview
            :templateType="form.templateType"
            :message-graphic-title="form.componentsJson.graphicTitle"
            :message-image-path="form.componentsJson.imagePath"
            :message-header="form.componentsJson.bodyHeader"
            :message-content="messageContent"
            :message-tip="form.componentsJson.bodyFooter"
            :message-button-list="form.componentsJson.buttons"
        />
      </div>
    </div>
  </CustomDialog>
</template>

<style scoped lang="scss">
:deep(.buttons-table .el-form-item__error) {
  position: static;
}

:deep(.graphic-title-form-item .el-form-item__error) {
  position: static;
  margin-top: -8px;
  line-height: 1.2;
}
</style>
