<script setup>
import {formatLanguages} from "@/utils/tools.js";
import {ElMessage} from "element-plus";
import PhonePreview from "@/components/PhonePreview/PhonePreview.vue";
import {addPlatformTemplate, getPlatformTemplateDetail, getRecommendPhrase} from "@/api/template.js";
import useTableHeight from "@/hooks/useTableHeight.js";

const {tableHeight} = useTableHeight();
const dialogHeight = computed(() => `${Math.max(tableHeight.value - 280, 420)}px`)

const props = defineProps({
  rowData: Object,
  langList: Object,
  detailTemplateVisible: Boolean,
})

const emits = defineEmits(["update:detailTemplateVisible"]);

let messageContent = ''
watch(() => props.detailTemplateVisible, (newValue) => {
  if (newValue) {
    messageContent = '[示例] 告别卡顿，开启高效创作！这款新品手提电脑搭载最新酷睿处理器与高刷全面屏，无论多任务处理还是创意设计，都能流畅运行。立即点击下方链接了解详情，让生产力即刻起飞！'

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

const handleClose = () => {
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

  formRef.value.resetFields()
  emits('update:detailTemplateVisible', false)
}
</script>

<template>
  <CustomDialog
      :model-value="detailTemplateVisible"
      :append-to-body="true"
      :show-footer="false"
      title="模板详情"
      width="75%"
      :height="dialogHeight"
      @close="handleClose"
      destroy-on-close
  >
    <div class="flex p-4">
      <el-form class="w-2/3" ref="formRef" :model="form">
        <el-row :gutter="24">
          <el-col :span="12">
            <el-form-item label="模板名称：" prop="title">
              <el-input v-model="form.title" placeholder="请输入模板标题" disabled clearable/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="语言：" prop="language">
              <el-select v-model="form.language" placeholder="请选择语言" disabled>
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
              <el-radio-group v-model="form.templateType" disabled>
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
                <el-form-item v-if="form.templateType === 2" label="标题：" label-width="60px">
                  <div class="flex items-center w-full mb-3">
                    <el-input
                        v-model="form.componentsJson.graphicTitle"
                        placeholder="请输入图片标题"
                        clearable
                        disabled
                    />
                  </div>
                </el-form-item>
                <!--开头-->
                <el-form-item label="开头：" label-width="60px">
                  <div class="flex items-center w-full">
                    <el-input
                        v-model="form.componentsJson.bodyHeader"
                        placeholder="建议空白不填写"
                        disabled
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
                  <div class="flex items-start w-full">
                    <div class="relative w-full">
                      <el-input
                          style="width: 100%;"
                          type="textarea"
                          v-model="form.componentsJson.bodyFooter"
                          :rows="5"
                          placeholder="请输入"
                          resize="none"
                          clearable
                          disabled
                      />
                    </div>
                  </div>
                </el-form-item>
              </div>

              <!--按钮-->
              <div class="w-full">
                <el-form-item>
                  <el-table
                      :data="form.componentsJson.buttons"
                      border
                      style="width: 100%;margin-top: 20px;"
                  >
                    <el-table-column prop="text" align="center" label="按钮名称" width="150">
                      <template #default="{row}">
                        <el-input v-model="row.text" :maxlength="5" placeholder="请输入按钮名称" disabled clearable/>
                      </template>
                    </el-table-column>

                    <el-table-column prop="url" align="center" label="跳转链接">
                      <template #default="{row}">
                        <el-input v-model="row.url" placeholder="请输入跳转链接" disabled clearable/>
                      </template>
                    </el-table-column>

                    <el-table-column align="center" label="操作" width="80">
                      <template #default="{row}">
                        <el-link type="info" underline="never" disabled>删除</el-link>
                      </template>
                    </el-table-column>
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

</style>
