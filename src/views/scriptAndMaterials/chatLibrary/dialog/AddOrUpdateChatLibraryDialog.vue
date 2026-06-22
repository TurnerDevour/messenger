<script setup>
import {addOrUpdateType} from "@/api/tenantTextScript.js";
import {ElMessage} from "element-plus";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

const tenantAccountStore = useTenantAccountStore()
const props = defineProps({
  addOrUpdateChatLibraryVisible: Boolean,
  groupRow: Object,
  owner: Number,
})
const emit = defineEmits(['update:addOrUpdateChatLibraryVisible', 'refresh'])

watch(() => props.addOrUpdateChatLibraryVisible, (val) => {
  if (val) {
    if (props.groupRow) {
      form.value.name = props.groupRow.name
    }
  }
})

const formRef = ref()
const form = ref({
  name: '',
})
const rules = ref({
  name: [
    {required: true, message: '请输入分组名称', trigger: 'blur'},
    {min: 1, max: 10, message: '长度在 1 到 10 个字符', trigger: 'blur'},
    {pattern: /^[^`~!@#$%^&*()_+<>?:"{},.\/;'[\]\s]+$/, message: '不允许输入特殊字符和空格', trigger: 'blur'},
  ],
})

const handleClose = () => {
  formRef.value.resetFields()
  form.value.name = ''
  emit('update:addOrUpdateChatLibraryVisible', false)
}

const submitLoading = ref(false)
const handleConfirm = async () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      const params = {
        owner: props.owner === 1 ? tenantAccountStore.userInfo?.id : null,
        name: form.value.name
      };
      if (props.groupRow?.id) {
        params.id = props.groupRow.id;
      }
      try {
        submitLoading.value = true;
        const res = await addOrUpdateType(params);
        if (res.status === 0) {
          ElMessage.success(props.groupRow ? '编辑成功' : '新增成功');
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
      :model-value="addOrUpdateChatLibraryVisible"
      :show-footer="true"
      :title="props.groupRow ? '编辑话术分组' : '新增话术分组'"
      :confirm-loading="submitLoading"
      width="30%"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        class="px-4 pt-8"
        @submit.prevent="handleConfirm">
      <el-form-item label="分组名称" prop="name">
        <el-input v-model="form.name" :min="1" :max="10" :maxlength="10"/>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>

<style scoped lang="scss">
</style>
