<script setup>
import {addOrUpdateTextscript, getAllType, getTextscriptList} from "@/api/tenantTextScript.js";
import {ElMessage} from "element-plus";
import EmojiPackage from "@/components/EmojiPackage/EmojiPackage.vue";

const props = defineProps({
  addOrUpdateSpeechVisible: {
    type: Boolean,
    default: false,
  },
  textscriptTypeId: {
    type: [Number, String],
    default: null,
  },
  speechRow: {
    type: Object,
    default: null,
  },
  owner: {
    type: [Number, String, Object],
    default: null,
  },
})
const emit = defineEmits(['update:addOrUpdateSpeechVisible', 'refresh'])

watch(() => props.addOrUpdateSpeechVisible, (val) => {
  if (val) {
    if (props.speechRow) {
      console.log(props.speechRow)
      form.value.textscriptTypeId = props.speechRow?.textscriptTypeId
      form.value.content = props.speechRow?.content
    }

    getDataList()
  }
})

const formRef = ref()
const form = ref({
  textscriptTypeId: null,
  content: '',
})
const rules = ref({
  textscriptTypeId: [
    {required: true, message: '请选择所属分组', trigger: 'change'},
  ],
  content: [
    {required: true, message: '请输入话术内容', trigger: 'blur'},
    // 内容不能包含空格
    {pattern: /\S/, message: '话术内容不能为空格', trigger: 'blur'},
  ],
})

// 获取分组
const groupList = ref([])
const getDataList = async () => {
  const res = await getAllType()
  try {
    if (res.status === 0) {
      groupList.value = res.data
    }
  } catch (e) {
    console.log(e)
  }
}

// 选择表情
const handleSelectEmoji = (emoji) => {
  form.value.content += emoji.i;
}

const handleClose = () => {
  formRef.value.resetFields()
  form.value.textscriptTypeId = null
  form.value.content = ''
  emit('update:addOrUpdateSpeechVisible', false)
}

const submitLoading = ref(false)
const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      const payload = {
        textscriptTypeId: form.value.textscriptTypeId,
        owner: props.owner,
        content: form.value.content,
      };
      if (props.speechRow) {
        payload.id = props.speechRow?.textscriptId
      }
      try {
        submitLoading.value = true
        const res = await addOrUpdateTextscript(payload);
        if (res.status === 0) {
          ElMessage.success(props.speechRow ? '编辑成功' : '新增成功');
          handleClose();
          emit('refresh');
        }
        submitLoading.value = false
      } catch (e) {
        submitLoading.value = false
        console.log(e);
      }
    }
  });
};
</script>

<template>
  <CustomDialog
      :model-value="addOrUpdateSpeechVisible"
      :title=" props.speechRow ? '编辑话术' : '新增话术'"
      :confirm-loading="submitLoading"
      show-footer
      width="50%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        class="px-4 pt-8"
    >
      <el-form-item label="所属分组：" prop="textscriptTypeId">
        <el-select v-model="form.textscriptTypeId" style="width: 180px;" placeholder="请选择分组" clearable>
          <el-option
              v-for="item in groupList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="话术内容：" prop="content">
        <!--表情包-->
        <div class="border  w-full">
          <div class="h-10 flex items-center">
            <el-icon :size="22" class="cursor-pointer ml-2">
              <el-popover
                  :width="0"
                  placement="left-start"
                  popper-style="padding: 0;"
                  trigger="click"
              >
                <template #reference>
                  <svg-icon icon-class="smile" color="#515151" size="16"/>
                </template>
                <!--表情包-->
                <emoji-package @selectEmoji="handleSelectEmoji"/>
              </el-popover>
            </el-icon>
          </div>
          <div>
            <el-input v-model="form.content" :maxlength="500" resize="none" :rows="13" show-word-limit type="textarea"/>
          </div>
        </div>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>

<style lang="scss" scoped>

</style>

