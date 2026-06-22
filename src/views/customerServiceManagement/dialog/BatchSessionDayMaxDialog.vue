<script setup>
import {ElMessage} from "element-plus";
import {addOrUpdateSubAccountApi} from "@/api/tenantAccount.js";

const props = defineProps({
  selectedRows: Array,
  batchSessionDayMaxVisible: Boolean,
});
const emit = defineEmits(['update:editSessionDayMaxVisible', 'refreshData']);


const filteredRows = ref([])
const formRef = ref()
const form = ref({
  sessionDayMax: null
})
const rules = ref({
  sessionDayMax: [
    {required: true, message: '请输入每日自动分配上限', trigger: 'blur'},
  ]
})

watch(() => props.batchSessionDayMaxVisible, (val) => {
  if (val) {
    if (props.selectedRows) {
      filteredRows.value = props.selectedRows.filter(row => row.roleId !== 1);
    }
  }
})

const handleClose = () => {
  emit('update:batchSessionDayMaxVisible', false)
  formRef.value.resetFields()
}

const submitLoading = ref(false)
const handleSubmit = async () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      let successCount = 0;
      let failCount = 0;
      for (const row of filteredRows.value) {
        try {
          const res = await addOrUpdateSubAccountApi({
            id: row.id,
            ...form.value
          });

          if (res?.status === 0) successCount += 1;
          else failCount += 1;
        } catch (e) {
          submitLoading.value = false
          failCount += 1;
        }
      }

      if (successCount > 0) ElMessage.success(`修改成功 ${successCount} 个`);
      if (failCount > 0) ElMessage.error(`修改失败 ${failCount} 个`);

      submitLoading.value = false
      emit('refreshData')
      handleClose()
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="batchSessionDayMaxVisible"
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

<style scoped lang="scss">
@use "@/assets/scss/custom-theme";
</style>
