<script setup>
import {ElMessage} from "element-plus";
import {addOrUpdateSubAccountApi} from "@/api/tenantAccount.js";

const props = defineProps({
  editSessionDayMaxVisible: Boolean,
  sessionDayMaxData: Object
});
const emit = defineEmits(['update:editSessionDayMaxVisible', 'refreshData']);


const formRef = ref()
const form = ref({
  sessionDayMax: null
})
const rules = ref({
  sessionDayMax: [
    {required: true, message: '请输入每日自动分配上限', trigger: 'blur'},
  ]
})

watch(() => props.editSessionDayMaxVisible, (val) => {
  if (val) {
    form.value.sessionDayMax = props.sessionDayMaxData.sessionDayMax
  }
})

const handleClose = () => {
  emit('update:editSessionDayMaxVisible', false)
  formRef.value.resetFields()
}

const submitLoading = ref(false)
const handleSubmit = async () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        submitLoading.value = true
        const res = await addOrUpdateSubAccountApi({
          id: props.sessionDayMaxData.id,
          sessionDayMax: form.value.sessionDayMax
        })

        if (res.status === 0) {
          ElMessage.success('修改成功')
          handleClose()
          submitLoading.value = false
          emit('refreshData')
        }
      } catch (e) {
        submitLoading.value = false
        console.log(e)
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="editSessionDayMaxVisible"
      :confirm-loading="submitLoading"
      title="每日自动分配上限"
      width="20%"
      @close="handleClose"
      @confirm="handleSubmit"
  >
    <el-form
        ref="formRef"
        class="pt-8 flex flex-col items-center"
        :model="form"
        :rules="rules"
        label-position="top"
        @submit.prevent="handleSubmit"
    >
      <el-form-item label="每日自动分配上限：" prop="sessionDayMax">
        <el-input-number
            v-model="form.sessionDayMax"
            :min="0"
            :max="9999"
            :step="1"
            step-strictly
            placeholder="请输入"
            clearable
            :controls="false"
        >
          <template #suffix>个/每日</template>
        </el-input-number>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>
