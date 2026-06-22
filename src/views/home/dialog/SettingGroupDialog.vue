<script setup>
import {batSettingCronyGroup} from "@/api/cronyGroup.js";
import {ElMessage} from "element-plus";
import {useSessionStore} from "@/store/modules/useSessionStore.js";


const sessionStore = useSessionStore()

const props = defineProps({
  checkedList: Array,
  settingGroupVisible: Boolean,
  selectedItem: Object
})
const emit = defineEmits(['update:settingGroupVisible', 'refreshData'])

const customGroupList = ref([]) // 自定义分组
const formRef = ref()
const form = ref({
  fansIds: null,
  groupId: null
})
const rules = {
  groupId: [
    {required: false, message: '请选择分组', trigger: 'blur'},
  ]
}

const filterGroupType = () => {
  // 获取自定义分组
  customGroupList.value = sessionStore.allGroupList.group.filter(item => item.isDefault === false)
}

watch(() => props.settingGroupVisible, (newVal) => {
  if (newVal) {
    filterGroupType()
    if (props.checkedList.length > 0) {
      form.value.fansIds = props.checkedList
    } else {
      form.value.fansIds = [props.selectedItem?.id]
    }
  }
})

const handleClose = () => {
  formRef.value.resetFields()
  emit('update:settingGroupVisible', false)
}

const loading = ref(false)
const handleConfirm = () => {
  formRef.value.validate(async valid => {
    if (valid) {
      loading.value = true
      try {
        const res = await batSettingCronyGroup(form.value)
        if (res.status === 0) {
          ElMessage({
            type: form.value.groupId ? 'success' : 'info',
            message: form.value.groupId ? '设置分组成功' : '取消分组成功'
          })
          emit('refreshData')
          handleClose()
        }
      } catch (e) {
        console.log(e)
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="settingGroupVisible"
      :show-footer="true"
      :confirm-loading="loading"
      show-success-footer
      title="设置分组"
      width="20%"
      show-close-btn-color
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-4 pt-8" ref="formRef" :model="form" :rules="rules">
      <el-form-item label="分组：" prop="groupId">
        <el-select v-model="form.groupId" placeholder="分组为空则取消分组" clearable>
          <el-option
              v-for="item in customGroupList"
              :key="item.id"
              :label="item.groupName"
              :value="item.id"
          />
        </el-select>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>