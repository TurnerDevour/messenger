<script setup>
import {batDeleteRelByCronyIdCronyGroup, batDeleteRelCronyGroup, batSettingCronyGroup} from "@/api/cronyGroup.js";
import {ElMessage} from "element-plus";
import {useSessionStore} from "@/store/modules/useSessionStore.js";


const sessionStore = useSessionStore()

const props = defineProps({
  groupIds: Array,
  checkedList: Array,
  batchSettingGroupVisible: Boolean,
  selectedItem: Object
})
const emit = defineEmits(['update:batchSettingGroupVisible', 'refreshData'])

const customGroupList = ref([]) // 自定义分组
const formRef = ref()
const form = ref({
  cronyIds: [],
  cronyId: null,
  groupIds: null,
  groupId: null
})
const rules = {
  groupIds: [
    {required: false, message: '请选择要取消的分组', trigger: 'blur'},
  ],
  groupId: [
    {required: false, message: '请选择要取消的分组', trigger: 'blur'},
  ]
}

const filterGroupType = () => {
  // 获取自定义分组
  customGroupList.value = sessionStore.allGroupList.group.filter(item => item.isDefault === false)
}

watch(() => props.batchSettingGroupVisible, (newVal) => {
  if (newVal) {
    filterGroupType()

    if (props.checkedList.length > 0) {
      form.value.cronyIds = props.checkedList
      form.value.groupId = props.selectedItem.groupId
    } else {
      form.value.cronyId = props.selectedItem?.id
      form.value.groupIds = props.selectedItem?.groupId
    }

    console.log(form.value)
  }
})

const handleClose = () => {
  form.value.cronyId = null
  form.value.groupIds = null
  form.value.cronyIds = []
  form.value.groupId = null
  formRef.value.resetFields()
  emit('update:batchSettingGroupVisible', false)
}

const handleClear = () => {
  if (props.checkedList.length > 0) {
    form.value.groupId = null
  } else {
    form.value.groupIds = null
  }
}

const handleConfirm = () => {
  formRef.value.validate(async valid => {
    if (valid) {
      if (form.value.groupId === null && form.value.groupIds === null) {
        formRef.value.validate(async valid => {
          if (valid) {
            let res;
            if (props.checkedList.length <= 0) {
              res = await batDeleteRelByCronyIdCronyGroup({
                cronyId: props.selectedItem?.id,
                groupIds: props.selectedItem.groupId
              })
            } else {
              res = await batDeleteRelCronyGroup({
                cronyIds: props.checkedList,
                groupId: props.selectedItem.groupId
              })
            }

            if (res.status === 0) {
              ElMessage.success('取消设置分组成功')
              emit('refreshData')
              handleClose()
            }
          }
        })
      } else {
        const res = await batSettingCronyGroup({
          cronyIds: props.checkedList.length > 0 ? form.value.cronyIds : form.value.cronyId,
          groupId: props.checkedList.length > 0 ? form.value.groupId : form.value.groupIds
        })
        if (res.status === 0) {
          ElMessage.success('设置分组成功')
          emit('refreshData')
          handleClose()
        }
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="batchSettingGroupVisible"
      :show-footer="true"
      show-success-footer
      title="取消设置分组"
      width="25%"
      show-close-btn-color
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form class="px-4 pt-8" ref="formRef" :model="form" :rules="rules">
      <el-form-item v-if="props.checkedList.length <= 0" label="分组：" prop="groupIds">
        <el-select v-model="form.groupIds" placeholder="请选择要取消的分组" clearable @clear="handleClear">
          <el-option
              v-for="item in customGroupList"
              :key="item.id"
              :label="item.groupName"
              :value="item.id"
          />
        </el-select>
      </el-form-item>

      <el-form-item v-else label="分组：" prop="groupId">
        <el-select v-model="form.groupId" placeholder="请选择要取消的分组" clearable @clear="handleClear">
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
