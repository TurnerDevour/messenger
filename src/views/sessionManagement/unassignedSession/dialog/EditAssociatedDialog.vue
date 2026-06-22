<script setup>
import SvgIcon from "@/components/SvgIcon/index.vue";
import {coverSetting, getSettingBychannelId} from "@/api/associatedAccount.js";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {staticFileUrl} from "@/utils/config.js";
import {CaretBottom, CaretTop, Delete, Plus} from "@element-plus/icons-vue";
import {ElMessage} from "element-plus";

const props = defineProps({
  fansType: Number,
  editAssociatedVisible: Boolean,
  associatedData: Object
})
const emit = defineEmits(['update:editAssociatedVisible', 'refreshData'])
const formRef = ref()
const form = ref({
  channelName: null,
  subAllocType: 1
})

watch(() => props.editAssociatedVisible, async (val) => {
  if (val) {
    console.log(props.associatedData)
    form.value.channelName = props.associatedData.channelName

    await getAssociatedSetting()
    await getSubAccountDList()
  }
})

// 根据lineInfoId获取关联账号设置
const associatedAccountList = ref([])
const getAssociatedSetting = async () => {
  const res = await getSettingBychannelId({channelId: props.associatedData.channelId})
  if (res.status === 0) {
    associatedAccountList.value = res.data.associatedAccounts.sort((a, b) => a.associatedOrder - b.associatedOrder)
    form.value.subAllocType = res.data.subAllocType
  }
}

// 获取客服账号列表 csrAccountId === id
const subAccountList = ref([])
const getSubAccountDList = async () => {
  const res = await getSubAccountPageApi({page: {current: 1, size: 9999}})
  if (res.status === 0) {
    subAccountList.value = res.data.records
  }
}

// 判断是否要禁用某个客服选项
const isOptionDisabled = (currentRow, optionId) => {
  return associatedAccountList.value.some(item =>
      item.csrAccountId === optionId && item.associatedOrder !== currentRow.associatedOrder)
}

// 删除关联客服
const removeAssociated = (row) => {
  const index = associatedAccountList.value.findIndex(item => item.associatedOrder === row.associatedOrder)
  if (index !== -1) {
    associatedAccountList.value.splice(index, 1)
  }
}

// 新增关联客服
const handleAddAssociated = () => {
  associatedAccountList.value = [
    ...associatedAccountList.value,
    {
      csrAccountId: null,
      associatedOrder: associatedAccountList.value.length + 1
    }
  ]
}

// 上移
const handleCaretTop = (item) => {
  const index = associatedAccountList.value.findIndex(account => account.associatedOrder === item.associatedOrder);
  if (index > 0) { // 如果不是第一个元素
    // 与上一个元素交换位置
    [associatedAccountList.value[index], associatedAccountList.value[index - 1]] = [associatedAccountList.value[index - 1], associatedAccountList.value[index]];
    // 更新associatedOrder
    associatedAccountList.value.forEach((account, idx) => {
      account.associatedOrder = idx + 1;
    });
  }
}

// 下移
const handleCaretBottom = (item) => {
  const index = associatedAccountList.value.findIndex(account => account.associatedOrder === item.associatedOrder);
  // 如果不是最后一个元素
  if (index !== -1 && index < associatedAccountList.value.length - 1) {
    // 与下一个元素交换位置
    [associatedAccountList.value[index], associatedAccountList.value[index + 1]] = [associatedAccountList.value[index + 1], associatedAccountList.value[index]];
    // 更新associatedOrder
    associatedAccountList.value.forEach((account, idx) => {
      account.associatedOrder = idx + 1;
    });
  }
}

const handleClose = () => {
  emit('update:editAssociatedVisible', false)
  formRef.value.resetFields()
}

const handleSubmit = async () => {
  associatedAccountList.value = associatedAccountList.value.filter(item => item.csrAccountId !== null)

  const res = await coverSetting({
    fansType: props.fansType,
  }, {
    channelId: props.associatedData.channelId,
    subAllocType: form.value.subAllocType,
    fbAssociatedAccounts: associatedAccountList.value
  })

  if (res.status === 0) {
    ElMessage.success("新增成功")
    handleClose()
    emit('refreshData')
  }
}
</script>

<template>
  <CustomDialog
      :model-value="editAssociatedVisible"
      draggable
      title="编辑关联客服"
      width="32%"
      @close="handleClose"
      @confirm="handleSubmit"
  >
    <el-form class="p-4" :model="form" ref="formRef">
      <el-form-item label="公共主页：">
        <el-input style="width: 300px;height: 36px;" v-model="form.channelName" disabled>
          <template #prefix>
            <el-avatar :src="staticFileUrl+props.associatedData.accountAvatar" size="small" class="mr-2">
              <svg-icon icon-class="user" size="24"/>
            </el-avatar>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="分配顺序：">
        <el-radio-group v-model="form.subAllocType">
          <el-radio :value="1">优先分配给接待量最少客服</el-radio>
          <el-radio :value="2">指定排序（若满接待量，则往后顺延）</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="">
        <el-table
            :data="associatedAccountList"
            border
            style="width: 100%"
            size="small"
        >
          <el-table-column prop="lineAccount" align="center" label="客服名称">
            <template #default="{row}">
              <el-select v-model="row.csrAccountId" placeholder="请选择" clearable>
                <el-option
                    v-for="item in subAccountList"
                    :key="item.id"
                    :label="`${item.employeeName}（${item.accountName}）`"
                    :value="item.id"
                    :disabled="isOptionDisabled(row, item.id)"
                >
                  <div class="flex">
                    <div class="flex-1">
                      <span class="truncate">{{ item.employeeName }}（{{ item.accountName }}）</span>
                    </div>
                    <div>
                      <el-tag v-if="item.enableStatus" type="success">在用</el-tag>
                      <el-tag v-else type="success">停用</el-tag>
                    </div>
                  </div>
                </el-option>
              </el-select>
            </template>
          </el-table-column>

          <el-table-column v-if="form.subAllocType === 2" prop="subAllocType" align="center" label="排序" width="100">
            <template #default="{row}">
              <div class="flex items-center justify-center">
                <div class="flex items-center justify-center  w-4 h-4 rounded-full cursor-pointer bg-[#5861FE]" @click="handleCaretTop(row)">
                  <el-icon size="14" color="#FFFFFF">
                    <CaretTop/>
                  </el-icon>
                </div>
                <div class="flex items-center justify-center w-4 h-4 rounded-full ml-3 cursor-pointer bg-[#5861FE]" @click="handleCaretBottom(row)">
                  <el-icon size="14" color="#FFFFFF">
                    <CaretBottom/>
                  </el-icon>
                </div>
              </div>
            </template>
          </el-table-column>

          <el-table-column align="center" label="操作" width="100">
            <template #default="{row}">
              <el-link type="danger" underline="never" :icon="Delete" @click="removeAssociated(row)"/>
            </template>
          </el-table-column>
        </el-table>

        <!-- 在表格最后一行新增一条数据的按钮 -->
        <div class="w-full h-11 flex justify-center items-center mt-2 border-2 border-dashed" @click="handleAddAssociated">
          <el-link type="primary" underline="never" :icon="Plus" class="w-full">
            新增行
          </el-link>
        </div>
      </el-form-item>
    </el-form>
  </CustomDialog>
</template>

<style scoped lang="scss">
:deep(.el-input.is-disabled .el-input__wrapper) {
  background-color: #ffffff;
}

:deep(.el-input.is-disabled .el-input__inner) {
  color: #424242;
  -webkit-text-fill-color: #424242;
}
</style>
