<script setup>
import {addOrUpdateTextscript} from "@/api/tenantTextScript.js";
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
  speechId: {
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
    if (props.speechId) {
      form.value.content = decodeURIComponent(props.speechRow.content)
    }
  }
})

const formRef = ref()
const form = ref({
  content: '',
})
const rules = ref({
  content: [
    {required: true, message: '请输入话术内容', trigger: 'blur'},
  ],
})

// 选择表情
const handleSelectEmoji = (emoji) => {
  form.value.content += emoji.i;
}

const handleClose = () => {
  formRef.value.resetFields()
  form.value.content = ''
  emit('update:addOrUpdateSpeechVisible', false)
}

const loading = ref(false)
const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const payload = {
          textscriptTypeId: props.textscriptTypeId,
          owner: props.owner,
          content: encodeURIComponent(form.value.content),
        };
        if (props.speechId) payload.id = props.speechId;

        const res = await addOrUpdateTextscript(payload);
        if (res.status === 0) {
          ElMessage.success(props.speechId ? '编辑成功' : '新增成功');
          handleClose();
          emit('refresh');
        }
      } catch (e) {
        console.log(e);
      } finally {
        loading.value = false;
      }
    }
  });
};
</script>

<template>
  <CustomDialog
      :model-value="addOrUpdateSpeechVisible"
      :title=" speechId ? '编辑话术' : '新增话术'"
      :confirm-loading="loading"
      show-footer
      width="50%"
      show-close-btn-color
      @close="handleClose"
      @confirm="handleConfirm"
      destroy-on-close
  >
    <el-form ref="formRef" :model="form" :rules="rules" class="px-4 pt-8">
      <el-form-item label="话术内容：" prop="content">
        <!--表情包-->
        <div class="border h-80 w-full">
          <div class="border-b h-10 flex items-center">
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
            <el-input
                v-model="form.content"
                :maxlength="500"
                resize="none"
                :rows="13"
                show-word-limit
                type="textarea"
            />
          </div>
        </div>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>

<style lang="scss" scoped>
:deep(.el-form-item__error) {
  margin-top: 8px;
}
</style>

