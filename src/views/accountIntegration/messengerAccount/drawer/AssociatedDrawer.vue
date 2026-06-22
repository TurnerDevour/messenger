<script setup lang="js">
import {staticFileUrl} from "@/utils/config.js";
import {coverSetting, getSettingBychannelId} from "@/api/associatedAccount.js";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {CaretBottom, CaretTop, Delete, Plus} from "@element-plus/icons-vue";
import {ElMessage} from "element-plus";

const props = defineProps({
  associatedDrawer: Boolean,
  associatedData: Object,
  batchAssociatedData: Array
})
const emit = defineEmits(['update:associatedDrawer', 'refreshData'])

watch(() => props.associatedDrawer, (val) => {
  if (val) {
    sessionRadioType.value = props.associatedData?.associateType
    getSubAccountDList()
    if (props.associatedData) {
      getAssociatedSettingByChannelId()
    }
  }
})

const channelName = computed(() => {
  if (props.batchAssociatedData?.length > 0) {
    return props.batchAssociatedData.map(item => item.remarkName || item.name).join('、')
  }
  return ''
})

const channelIds = computed(() => {
  if (props.batchAssociatedData?.length > 0) {
    return props.batchAssociatedData.map(item => item.fbPageId)
  }
  return []
})

const sessionRadioType = ref(1)
const formRef = ref()
const form = ref({
  type: [1, 3], // 会话权限 1-私信 3-评论
  subAllocType: 1, // 分配方式 1-优先分配给接待量最少客服 2-指定排序
})
const rules = ref({
  type: [
    {type: 'array', required: true, message: '请至少选择一个会话权限', trigger: 'change'}
  ]
})

// 根据channelId获取关联客服设置
const associatedAccountList = ref([])
const associatedLoading = ref(false)
const getAssociatedSettingByChannelId = async () => {
  associatedLoading.value = false

  const res = await getSettingBychannelId({
    fansType: sessionRadioType.value,
    channelId: props.associatedData?.fbPageId
  })
  if (res.status === 0) {
    associatedAccountList.value = res.data.associatedAccounts.sort((a, b) => a.associatedOrder - b.associatedOrder)
    if (sessionRadioType.value === 1) {
      form.value.subAllocType = res.data.subAllocType
    } else if (sessionRadioType.value === 3) {
      form.value.subAllocType = res.data.cmSubAllocType
    }
  }

  associatedLoading.value = false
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
  form.value = {
    type: [1, 3],
    subAllocType: 1
  }
  sessionRadioType.value = 1
  associatedAccountList.value = []
  emit('update:associatedDrawer', false)
}

const handleConfirm = async () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      associatedAccountList.value = associatedAccountList.value.filter(item => item.csrAccountId !== null)

      let params = {}
      let sessionPermType = null
      if (props.associatedData) {
        sessionPermType = sessionRadioType.value
        params = {
          channelId: props.associatedData.fbPageId
        }
      } else if (props.batchAssociatedData?.length > 0) {
        if (form.value.type.length === 1) {
          sessionPermType = form.value.type[0]
        } else {
          sessionPermType = 13
        }
        params = {
          channelIds: channelIds.value
        }
      }

      const res = await coverSetting({fansType: sessionPermType}, {
        ...params,
        subAllocType: form.value.subAllocType,
        fbAssociatedAccounts: associatedAccountList.value
      })

      if (res.status === 0) {
        ElMessage.success("关联客服成功")
        handleClose()
        emit('refreshData')
      }
    }
  })
}
</script>

<template>
  <CustomDrawer
      title="关联客服"
      size="40%"
      :model-value="associatedDrawer"
      :destroyOnClose="true"
      @close="handleClose"
      @confirm="handleConfirm"
  >

    <div class="p-5">
      <!--头像-->
      <div v-if="associatedData" class="flex items-center gap-2">
        <div>
          <el-avatar :src="staticFileUrl+associatedData?.avatar" size="default" shape="circle">
            <img src="https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png" alt="头像" class="w-10 h-10 rounded-full"/>
          </el-avatar>
        </div>
        <div class="flex flex-col items-start">
          <span class="text-sm">{{ associatedData?.remarkName || associatedData?.name }}</span>
          <span class="text-[#999] text-xs">{{ associatedData?.fbPageId }}</span>
        </div>
      </div>

      <div v-else-if="batchAssociatedData?.length > 0" class="flex flex-col">
        <span class="">已选择：</span>
        <span class="text-justify text-xs">{{ channelName }}</span>
      </div>

      <div class="border my-2"></div>

      <el-form class="p-4" :model="form" ref="formRef" :rules="rules" @keyup.enter="handleConfirm">
        <el-form-item v-if="batchAssociatedData?.length > 0" label="会话权限：" prop="type">
          <el-checkbox-group v-model="form.type">
            <el-checkbox :value="1">私信</el-checkbox>
            <el-checkbox :value="3">评论</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item v-else-if="associatedData" label="会话权限：">
          <el-radio-group size="small" v-model="sessionRadioType" text-color="#fff" fill="#5861FE" @change="getAssociatedSettingByChannelId">
            <el-radio-button label="私信" :value="1"/>
            <el-radio-button label="评论" :value="3"/>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="会话分配顺序：" label-position="top">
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
              v-loading="associatedLoading"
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
                        <el-tag v-else type="danger">停用</el-tag>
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
    </div>

  </CustomDrawer>
</template>
