<script setup>
import CustomDialog from "@/components/Dialog/index.vue";
import {ref, watch, computed} from "vue";
import {ElMessage} from "element-plus";
import {addOrUpdateSubAccountApi, batSettingApi} from "@/api/tenantAccount.js";

const props = defineProps({
  modelValue: {
    type: Boolean,
    required: true,
  },
  selectedRows: {
    type: Array,
    default: () => [],
  },
  groupList: {
    type: Array,
    default: () => [],
  }
});

const emit = defineEmits(["update:modelValue", "refreshData"]);

const formRef = ref();
const loading = ref(false);

const form = ref({
  tenantAccountIds: [],
  groupId: null,
});

const rules = {
  groupId: [{required: true, message: "请选择分组", trigger: "change"}],
};

const displayGroupList = computed(() => {
  return props.groupList.filter(item => {
    return !item.isDefault;
  });
});

watch(() => props.modelValue, (val) => {
      if (val) {
        form.value.tenantAccountIds = props.selectedRows.map(item => item.id);
      }
    }
);

const handleClose = () => {
  form.value = {
    tenantAccountIds: [],
    groupId: null,
  };
  formRef.value.resetFields();
  emit("update:modelValue", false);
};

const handleConfirm = async () => {
  if (!formRef.value) return;
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        loading.value = true;
        const res = await batSettingApi(form.value);
        if (res.status === 0) {
          ElMessage.success(`成功设置客服分组`);
          emit("refreshData");
          handleClose();
        }
      } catch (e) {
        console.error(e);
        loading.value = false;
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
      title="批量设置分组"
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
      >
        <el-form-item prop="groupId">
          <template #label>
            <span>选中</span>
            <span class="text-primary text-lg mx-2">{{ form.tenantAccountIds.length }}</span>
            <span>名客服，转移至分组</span>
          </template>
          <el-select v-model="form.groupId" placeholder="请选择分组" style="width: 100%" filterable>
            <el-option
                v-for="item in displayGroupList"
                :key="item.id"
                :label="item.groupName"
                :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
    </div>
  </CustomDialog>
</template>