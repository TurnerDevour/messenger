<script setup>
import {addOrUpdateSubAccountApi, getSubAccountApi} from "@/api/tenantAccount.js";
import {ElMessage} from "element-plus";
import {InfoFilled} from "@element-plus/icons-vue";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {computed} from "vue";


const tenantAccountStore = useTenantAccountStore()
const props = defineProps({
  rowInfo: Object,
  groupList: Array,
  addOrUpdateCustomerServiceVisible: Boolean,
})
const emit = defineEmits(['update:addOrUpdateCustomerServiceVisible', 'refreshData'])

const formRef = ref()
const form = ref({
  accountName: null,
  accountPwd: null,
  employeeName: null,
  remark: null,
  enableStatus: true,
  autoAllocationSession: true,
  sessionDayMax: 100,
  roleId: 3,
  workType: 'allDay',
  scheduledWorkTime: null,
  scheduledOffTime: null,
  permShift: 0,// 会话转移权限
  permClaimSession: 0, // 会话认领权限
  permMass: 0, // 群发权限
  permSetpwd: 0, // 修改密码
  permAuthorizedLogin: 0, // 授权登录
  permChannelUsersCus: 0, // 查看客户列表
  permTemplate: 0, // 群发模板管理
  permProxyUser: 0, // 聊天权限
  groupId: null, // 客服分组ID
})
const rules = ref({
  employeeName: [
    {required: true, message: '请输入客服名称', trigger: 'blur'},
    {min: 2, max: 20, message: '长度在 6 到 20 个字符', trigger: 'blur'},
    {pattern: /^\S*$/, message: '不能输入空格', trigger: 'blur'}
  ],
  accountName: [
    {required: true, message: '请输入账号', trigger: 'blur'},
    {min: 1, max: 20, message: '长度在 1 到 20 个字符', trigger: 'blur'},
    {pattern: /^[a-zA-Z0-9_]+$/, message: '只能输入字母、数字、下划线', trigger: 'blur'}
  ],
  accountPwd: [
    {required: true, message: '请输入密码', trigger: 'blur'},
    {min: 1, max: 20, message: '长度在 1 到 20 个字符', trigger: 'blur'},
    {pattern: /^[a-zA-Z0-9_]+$/, message: '只能输入字母、数字、下划线', trigger: 'blur'}
  ],
  sessionDayMax: [
    {required: true, message: '请输入每日最大会话数', trigger: 'blur'},
    {type: 'number', message: '只能输入数字', trigger: 'blur'},
  ],
  permProxyUser: [
    {required: true, message: '请选择聊天权限', trigger: 'change'},
  ],
  scheduledTime: [
    {required: false, message: '请选择值班时间', trigger: 'change'},
    {
      trigger: 'change',
      validator: (rule, value, callback) => {
        if (form.value.workType === 'fixedTime') {
          if (!form.value.scheduledWorkTime || !form.value.scheduledOffTime) {
            callback(new Error('请选择值班时间'))
          } else {
            callback()
          }
        } else {
          callback()
        }
      }
    }
  ],
})

const displayGroupList = computed(() => {
  return props.groupList.filter(item => {
    return !item.isDefault;
  });
});

const getPermissionInfo = async (id) => {
  try {
    const res = await getSubAccountApi({accountId: id})
    if (res.status === 0) {
      console.log(res)
      form.value.permShift = res.data.permShift
      form.value.permClaimSession = res.data.permClaimSession
      form.value.permMass = res.data.permMass
      form.value.permSetpwd = res.data.permSetpwd
      form.value.permAuthorizedLogin = res.data.permAuthorizedLogin
      form.value.permChannelUsersCus = res.data.permChannelUsersCus
      form.value.permTemplate = res.data.permTemplate
      form.value.permProxyUser = res.data.permProxyUser
      form.value.groupId = res.data.groupId || null
    }
  } catch (e) {
    console.log(e)
  }
}

watch(() => props.addOrUpdateCustomerServiceVisible, (newValue) => {
  if (newValue) {
    if (props.rowInfo) {
      form.value = {
        accountName: props.rowInfo.accountName,
        accountPwd: props.rowInfo.accountPwd,
        employeeName: props.rowInfo.employeeName,
        remark: props.rowInfo.remark,
        enableStatus: props.rowInfo.enableStatus,
        autoAllocationSession: props.rowInfo.autoAllocationSession,
        sessionDayMax: props.rowInfo.sessionDayMax,
        roleId: 3,
        workType: props.rowInfo.workType,
        scheduledWorkTime: props.rowInfo.scheduledWorkTime || null,
        scheduledOffTime: props.rowInfo.scheduledOffTime || null,
      }

      getPermissionInfo(props.rowInfo.id)
    }
  }
})

// 监听启停状态
watch(() => form.value.enableStatus, (val) => {
  if (val === false && form.value.autoAllocationSession !== false) {
    form.value.autoAllocationSession = false
  }
})

const handleClose = () => {
  formRef.value.resetFields()
  form.value = {
    accountName: null,
    accountPwd: null,
    employeeName: null,
    remark: null,
    enableStatus: true,
    autoAllocationSession: true,
    sessionDayMax: 100,
    roleId: 3,
    workType: 'allDay',
    scheduledWorkTime: null,
    scheduledOffTime: null,
    permShift: 0,
    permClaimSession: 0,
    permMass: 0,
    permSetpwd: 0,
    permAuthorizedLogin: 0,
    permChannelUsersCus: 0,
    permTemplate: 0,
    permProxyUser: 0,
    groupId: null,
  }
  emit('update:addOrUpdateCustomerServiceVisible', false)
}

const submitLoading = ref(false)
const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (props.rowInfo) {
          form.value.id = props.rowInfo.id
        }
        submitLoading.value = true
        const res = await addOrUpdateSubAccountApi(form.value)
        if (res.status === 0) {
          ElMessage.success(`${props.rowInfo ? '编辑' : '新增'}成功`)
          emit('refreshData')
          handleClose()
          await tenantAccountStore.getUserInfoStorage()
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
      :model-value="addOrUpdateCustomerServiceVisible"
      :title="`${props.rowInfo ? '编辑' : '新增'}客服`"
      :confirm-loading="submitLoading"
      width="50%"
      @close="handleClose"
      @confirm="handleSubmit"
      destroy-on-close
  >
    <el-form
        class="p-4"
        ref="formRef"
        :model="form"
        :rules="rules"
        @submit.prevent="handleSubmit"
    >
      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="客服名称：" prop="employeeName">
            <el-input v-model="form.employeeName" placeholder="请输入客服名称" clearable/>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="状态：">
            <el-switch
                v-model="form.enableStatus"
                inline-prompt
                active-text="正常"
                inactive-text="停用"
                :active-value="true"
                :inactive-value="false"
                style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="登录账号：" prop="accountName">
            <el-input
                v-model="form.accountName"
                :disabled="!!props.rowInfo"
                autocomplete="off"
                name="accountName"
                placeholder="请输入登录账号"
                clearable
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="自动分配会话：">
            <el-switch
                :disabled="!form.enableStatus"
                v-model="form.autoAllocationSession"
                inline-prompt
                active-text="开启"
                inactive-text="关闭"
                :active-value="true"
                :inactive-value="false"
                style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="12" v-if="!rowInfo">
          <el-form-item label="密码：" prop="accountPwd">
            <el-input
                v-model="form.accountPwd"
                placeholder="请输入密码"
                type="password"
                autocomplete="new-password"
                name="accountPwd"
                show-password
                clearable
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="每日自动分配上限：" prop="sessionDayMax">
            <el-input-number v-model="form.sessionDayMax" :min="0" :max="9999" placeholder="请输入每日自动分配上限" step-strictly/>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="所属分组：">
            <el-select v-model="form.groupId" placeholder="请输入" style="width: 240px">
              <el-option
                  v-for="item in displayGroupList"
                  :key="item.id"
                  :label="item.groupName"
                  :value="item.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="聊天权限：" prop="permProxyUser">
            <el-select v-model="form.permProxyUser" placeholder="请输入" style="width: 240px">
              <el-option label="仅查看自己的会话" :value="0"/>
              <el-option label="查看分组内客服的会话" :value="1"/>
              <el-option label="查看所有人的会话" :value="2"/>
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="24">
          <el-form-item label="值班时间：" prop="scheduledTime">
            <div class="">
              <el-radio-group v-model="form.workType">
                <el-radio label="allDay">全天</el-radio>
                <el-radio label="fixedTime">固定时段</el-radio>
              </el-radio-group>
            </div>
            <div class="w-full flex flex-col shadow p-3" v-if="form.workType==='fixedTime'">
              <div class="flex">
                <el-time-picker
                    v-model="form.scheduledWorkTime"
                    format="HH:mm"
                    value-format="HH:mm:ss"
                    :picker-options="{selectableRange: '00:00:00 - 23:59:59',tep: 10}"
                    placeholder="开始时间"
                    clearable
                    style="width: 120px;"
                />

                <div class="mx-2">至</div>

                <el-time-picker
                    v-model="form.scheduledOffTime"
                    format="HH:mm"
                    value-format="HH:mm:ss"
                    :picker-options="{selectableRange: '00:00:00 - 23:59:59',step: 10}"
                    placeholder="结束时间"
                    clearable
                    style="width: 120px;"
                />
              </div>

              <div class="flex items-center w-full">
                <el-icon size="12" color="#999999" class="mr-1">
                  <InfoFilled/>
                </el-icon>
                <el-text size="small" type="info">提示：只有在值班时间内，会话才会分给该客服。否则会优先分给其他客服，或放未分配会话。</el-text>
              </div>
            </div>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="24">
          <el-form-item label="备注：">
            <el-input v-model="form.remark" type="textarea" :rows="5" resize="none" show-word-limit :maxlength="100" placeholder="请输入备注" clearable/>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="24">
          <el-form-item label="客服权限（可多选）：">
            <div class="flex w-full flex-wrap">
              <el-checkbox
                  v-model="form.permShift"
                  :true-value="1"
                  :false-value="0"
                  name="permShift"
              >
                转移会话
              </el-checkbox>
              <el-checkbox
                  v-model="form.permTemplate"
                  :true-value="1"
                  :false-value="0"
                  name="permTemplate"
              >
                群发模版管理
              </el-checkbox>
              <el-checkbox
                  v-model="form.permMass"
                  :true-value="1"
                  :false-value="0"
                  name="permMass"
              >
                客户群发
              </el-checkbox>
              <el-checkbox
                  v-model="form.permClaimSession"
                  :true-value="1"
                  :false-value="0"
                  name="permClaimSession"
              >
                主动领取会话
              </el-checkbox>
              <el-checkbox
                  v-model="form.permSetpwd"
                  :true-value="1"
                  :false-value="0"
                  name="permSetpwd"
              >
                设置密码
              </el-checkbox>
              <el-checkbox
                  v-model="form.permAuthorizedLogin"
                  :true-value="1"
                  :false-value="0"
                  name="permAuthorizedLogin"
              >
                集成帐号
              </el-checkbox>
              <el-checkbox
                  v-model="form.permChannelUsersCus"
                  :true-value="1"
                  :false-value="0"
                  name="permChannelUsersCus"
              >
                查看客户列表
              </el-checkbox>
            </div>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </CustomDialog>
</template>
