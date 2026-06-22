<script setup>
import CustomDialog from "@/components/Dialog/index.vue";
import {ref, watch} from "vue";
import {ElMessage} from "element-plus";
import {addOrUpdateGroupApi, addOrUpdateSubAccountApi} from "@/api/tenantAccount.js";

const props = defineProps({
  modelValue: {
    type: Boolean,
    required: true,
  },
  rowData: {
    type: Object,
    default: () => null,
  },
});

const emit = defineEmits(["update:modelValue", "refreshData"]);

const formRef = ref();
const loading = ref(false);

const form = ref({
  id: null,
  groupName: "",
});

const rules = {
  groupName: [
    {required: true, message: "请输入分组名称", trigger: "change"},
    {min: 1, max: 10, message: "长度请控制在 1至10个字", trigger: "change"},
    {pattern: /^\S*$/, message: "分组名称不能包含空格", trigger: "change"},
  ],
};

watch(() => props.modelValue, (val) => {
      if (val) {
        if (props.rowData) {
          form.value = {
            id: props.rowData.id,
            groupName: props.rowData.groupName,
          };
        } else {
          form.value = {
            id: null,
            groupName: "",
          };
        }
      }
    }
);

const handleClose = () => {
  form.value = {
    id: null,
    groupName: "",
  }
  formRef.value.resetFields();
  emit("update:modelValue", false);
  loading.value = false;
};

const handleConfirm = async () => {
  if (!formRef.value) return;
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        loading.value = true;
        const res = await addOrUpdateGroupApi({...form.value});
        if (res.status === 0) {
          ElMessage.success(props.rowData?.id ? "编辑成功" : "新增成功");
          emit("refreshData");
          handleClose();
        }
      } catch (e) {
        console.error(e);
      } finally {
        loading.value = false;
      }
    }
  });
};
</script>

<template>
  <CustomDialog
      :model-value="modelValue"
      :title="`${props.rowData?.id ? '编辑分组' : '新增分组'}`"
      width="400px"
      @close="handleClose"
      @confirm="handleConfirm"
      :confirm-loading="loading"
  >
    <div class="p-5">
      <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-width="100px"
          label-position="top"
          @submit.prevent="handleConfirm"
      >
        <el-form-item label="分组名称" prop="groupName">
          <el-input
              v-model="form.groupName"
              placeholder="请输入分组名称"
              :maxlength="10"
              show-word-limit
          />
        </el-form-item>
      </el-form>
    </div>
  </CustomDialog>
</template>

<style scoped lang="scss"></style>

