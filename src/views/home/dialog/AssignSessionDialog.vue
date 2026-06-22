<script setup>
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {ElMessage} from "element-plus";
import {assignSession} from "@/api/fans.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

const props = defineProps({
  checkedList: Array,
  assignSessionVisible: Boolean,
  selectedItem: Object
})
const emit = defineEmits(['update:assignSessionVisible', 'refreshData'])

const formRef = ref()
const form = ref({
  fansIds: null,
  fansOwner: null,
  allocationType: 4 // 4:会话转移
})
const rules = {
  fansOwner: [
    {required: true, message: '请选择客服', trigger: 'blur'},
  ]
}

const subAccountList = ref([])
const getSubAccountDList = async () => {
  const res = await getSubAccountPageApi({
    enableStatus: true,
    page: {current: 1, size: 9999}
  })
  if (res.status === 0) {
    // subAccountList.value = res.data.records.filter(item => item.id !== tenantAccountStore.userInfo?.id)
    subAccountList.value = res.data.records
  }
}

watch(() => props.assignSessionVisible, (newVal) => {
  if (newVal) {
    getSubAccountDList()

    if (props.checkedList.length > 0) {
      form.value.fansIds = props.checkedList
    } else {
      form.value.fansIds = [props.selectedItem?.id]
    }
  }
})

const handleClose = () => {
  formRef.value.resetFields()
  emit('update:assignSessionVisible', false)
};

const submitLoading = ref(false)
const handleConfirm = () => {
  formRef.value.validate(async valid => {
    if (valid) {
      submitLoading.value = true
      try {
        const res = await assignSession(form.value)
        if (res.status === 0) {
          props.checkedList.length > 0 ?
              ElMessage({
                message: '操作成功，请勿重复操作，等待后台数据自动更新中',
                type: 'success',
                duration: 5000
              }) :
              ElMessage.success('会话转移成功')
          emit('refreshData')
          handleClose()
        }

        submitLoading.value = false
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
      :model-value="assignSessionVisible"
      :show-footer="true"
      show-success-footer
      show-close-btn-color
      title="会话转移"
      width="20%"
      :confirm-loading="submitLoading"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-4 pt-8" ref="formRef" :model="form" :rules="rules">
      <el-form-item label="客服：" prop="fansOwner">
        <el-select v-model="form.fansOwner" placeholder="请选择">
          <el-option
              v-for="item in subAccountList"
              :key="item.id"
              :label="item.employeeName"
              :value="item.id"
          >
            <div class="flex items-center">
              <span class="flex-1 max-w-36 truncate"> {{ item.employeeName }}</span>
              <el-tag v-if="item.enableStatus" type="success">在用</el-tag>
              <el-tag v-else type="danger">停用</el-tag>
            </div>
          </el-option>
        </el-select>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>
