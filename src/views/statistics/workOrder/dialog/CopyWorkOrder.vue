<script setup>
import {Check} from "@element-plus/icons-vue";
import {countChannelType, getChannelPage} from "@/api/tenantInfo.js";
import {createTicket, getTicketDetail} from "@/api/ticket.js";
import {ElMessage} from "element-plus";

const props = defineProps({
  copyWorkOrder: Object,
  copyWorkOrderVisible: Boolean,
})
const emit = defineEmits(['update:copyWorkOrderVisible', 'refreshList'])

watch(() => props.copyWorkOrderVisible, async (newVal) => {
  if (newVal) {
    await getWorkOrderDetail()
    await initInvalidAccountCountOnOpen()
  }
})

const formRef = ref(null);
const submitLoading = ref(false);
const form = ref({
  name: null, // 名称
  accessPassword: null, // 访问密码
  channelIds: [], // 社媒渠道
  dataStartTime: null, // 数据开始时间
  deduplicationScope: 0, // 去重范围
  timeRangeType: 0, // 时间范围类型
  showCustomerStats: false, // 是否展示客户统计
  viewFanDetail: false, // 是否查看粉丝详情
  exportAccountList: false, // 是否导出账号列表
  exportCustomerList: false, // 是否导出客户列表
  remark: null // 备注
})
const rules = ref({
  name: [
    {required: true, message: '请输入名称', trigger: 'change'},
    {min: 1, max: 25, message: '长度请控制在1-25位字符', trigger: 'change'},
    {pattern: /^\S*$/, message: '不能输入空格', trigger: 'change'}
  ],
  channelIds: [
    {required: true, message: '请选择社媒账号', trigger: 'change'},
  ],
  accessPassword: [
    {min: 6, max: 20, message: '长度请控制在6-20位字符', trigger: 'change'},
    {pattern: /^\S*$/, message: '不能输入空格', trigger: 'change'},
    {pattern: /^[a-zA-Z0-9_]+$/, message: '只能输入字母、数字、下划线', trigger: 'change'}
  ]
})

const filterIconColor = computed(() => {
  return form.value.channelIds.length > 0 ? '#FFFFFF' : '#999999'
})

// 获取工单详情
const getWorkOrderDetail = async () => {
  try {
    const res = await getTicketDetail({ticketId: props.copyWorkOrder?.id})
    if (res.status === 0) {
      const data = res.data
      form.value.name = data.name || null
      form.value.accessPassword = data.accessPassword || null
      form.value.channelIds = data.channelIds || []
      form.value.dataStartTime = data.dataStartTime || null
      form.value.deduplicationScope = data.deduplicationScope ?? null
      form.value.timeRangeType = data.timeRangeType ?? null
      form.value.showCustomerStats = data.showCustomerStats || false
      form.value.viewFanDetail = data.viewFanDetail || false
      form.value.exportAccountList = data.exportAccountList || false
      form.value.exportCustomerList = data.exportCustomerList || false
      form.value.remark = data.remark || null
    }
  } catch (e) {
    console.log(e)
  }
}

// 账号筛选相关
const popoverRef2 = ref()
const fbAndInsAccountList = ref([])
const selectedAccountIds = ref([0])
const channelName = ref(null)
// 筛选账号
const getAllChannelAccountCount = async () => {
  try {
    const res = await countChannelType()
    if (res.status === 0) {
      fbAndInsAccountList.value = [
        {
          id: 0,
          channelType: 'all',
          channelTypeName: '所有社媒账号',
          fansType: null,
          border: true
        },
        {
          id: 2,
          channelType: 'messenger',
          channelTypeName: 'Messenger',
          fansType: 1,
        },
        {
          id: 3,
          channelType: 'messenger',
          channelTypeName: 'Facebook帖子评论',
          fansType: 3,
        },
        {
          id: 5,
          channelType: 'instagram',
          channelTypeName: 'Instagram私信',
          fansType: 1,
        },
        {
          id: 6,
          channelType: 'instagram',
          channelTypeName: 'Instagram帖子评论',
          fansType: 3,
        }
      ]
      selectedAccountIds.value = [0]
    }
  } catch (e) {
    console.log(e)
  }
}
// 从所选项收集 channelType
const channelTypes = computed(() => {
  if (selectedAccountIds.value.includes(0)) return []
  const idToType = new Map(fbAndInsAccountList.value.map(item => [item.id, item.channelType]))
  const types = selectedAccountIds.value.map(id => idToType.get(id)).filter(t => t && t !== 'all')
  return Array.from(new Set(types))
})
const resetRightSelection = () => {
  selectedChannelIds.value = []
  checkAllChannels.value = false
  isIndeterminateChannels.value = false
}
// 选择社媒账号类型
const toggleAccount = async (item) => {
  if (item.id === 0) {
    selectedAccountIds.value = [0]
  } else {
    if (selectedAccountIds.value.includes(0)) {
      selectedAccountIds.value = []
    }

    const idx = selectedAccountIds.value.indexOf(item.id)
    if (idx === -1) {
      selectedAccountIds.value.push(item.id)
    } else {
      selectedAccountIds.value.splice(idx, 1)
    }

    if (selectedAccountIds.value.length === 0) {
      selectedAccountIds.value = [0]
    }
  }

  // 2. 切换左侧类型后，重置右侧的勾选状态（避免旧数据的选中状态残留）
  resetRightSelection()

  // 3. 重新获取列表（注意：去掉了之前的 early return）
  await getChannelList()
}
// 获取社媒账号列表
const channelList = ref([])
const getChannelList = async (options = {autoSelectAllWhenAllType: true}) => {
  const {autoSelectAllWhenAllType} = options
  try {
    const res = await getChannelPage({
      current: 1,
      size: 9999,
      channelName: channelName.value,
      channelTypes: channelTypes.value
    })
    if (res.status === 0) {
      channelList.value = res.data.records
      if (
          autoSelectAllWhenAllType &&
          selectedAccountIds.value.length === 1 &&
          selectedAccountIds.value[0] === 0
      ) {
        selectedChannelIds.value = channelList.value.map(i => i.channelId)
        checkAllChannels.value = true
        isIndeterminateChannels.value = false
      }
    }
  } catch (e) {
    console.log(e)
  }
}
const syncCheckAllState = () => {
  const total = channelList.value.length
  const checked = selectedChannelIds.value.length
  checkAllChannels.value = total > 0 && checked === total
  isIndeterminateChannels.value = checked > 0 && checked < total
}
// 显示账号筛选弹窗
const hasInitSelectionFromForm = ref(false)
const showChannelAccountPopover = async () => {
  const autoSelectAllWhenAllType = !hasInitSelectionFromForm.value

  await getChannelList({autoSelectAllWhenAllType})
  await getAllChannelAccountCount()

  if (hasInitSelectionFromForm.value) {
    const available = new Set((channelList.value || []).map(i => i.channelId))
    selectedChannelIds.value = (form.value.channelIds || []).filter(id => available.has(id))
    syncCheckAllState()
  }
}
const initInvalidAccountCountOnOpen = async () => {
  hasInitSelectionFromForm.value = false

  if (!Array.isArray(form.value.channelIds) || form.value.channelIds.length === 0) {
    invalidCustomerIds.value = []
    selectedChannelIds.value = []
    checkAllChannels.value = false
    isIndeterminateChannels.value = false
    return
  }

  try {
    channelName.value = null

    await getAllChannelAccountCount()
    await getChannelList({autoSelectAllWhenAllType: false})

    const available = new Set((channelList.value || []).map(i => i.channelId))
    selectedChannelIds.value = (form.value.channelIds || []).filter(id => available.has(id))

    syncCheckAllState()
    calcInvalidFromSelected()

    hasInitSelectionFromForm.value = true
  } catch (e) {
    console.log(e)
  }
}

const selectedChannelIds = ref([]) // 选择的社媒账号id
const checkAllChannels = ref(false) // 全选社媒账号
const isIndeterminateChannels = ref(false) // 是否是半选状态
const handleCheckAllChannelsChange = (val) => {
  if (val) {
    selectedChannelIds.value = channelList.value.map(i => i.channelId)
  } else {
    selectedChannelIds.value = []
  }
  isIndeterminateChannels.value = false
}
const handleChannelGroupChange = (val) => {
  const total = channelList.value.length
  checkAllChannels.value = total > 0 && val.length === total
  isIndeterminateChannels.value = val.length > 0 && val.length < total
}

// 隐藏账号筛选弹窗
const hideChannelAccountPopover = () => {
  selectedAccountIds.value = [0]
  channelName.value = null
  selectedChannelIds.value = []
  checkAllChannels.value = false
  isIndeterminateChannels.value = false
}
// 重置账号筛选
const handleRestChannelAccount = () => {
  selectedAccountIds.value = [0]
  channelName.value = null
  selectedChannelIds.value = []
  checkAllChannels.value = false
  isIndeterminateChannels.value = false

  form.value.channelIds = []

  getChannelList()

  popoverRef2.value.hide()
}
// 应用账号筛选
const invalidCustomerIds = ref([])
const calcInvalidFromSelected = () => {
  const selectedSet = new Set(form.value.channelIds || [])
  invalidCustomerIds.value = (channelList.value || [])
      .filter(item => selectedSet.has(item.channelId))
      .filter(item => item?.channelAccountsStatus?.messengerStatus !== 1)
      .map(item => item.channelId)
}
const handleFilterChannelAccount = () => {
  // 只收集合法的 channelId 数组
  form.value.channelIds = [...selectedChannelIds.value]

  calcInvalidFromSelected()

  popoverRef2.value.hide()
}

const handleClose = () => {
  form.value = {
    name: null, // 名称
    accessPassword: null, // 访问密码
    channelIds: [], // 社媒渠道
    dataStartTime: null, // 数据开始时间
    deduplicationScope: 0, // 去重范围
    timeRangeType: 0, // 时间范围类型
    showCustomerStats: false, // 是否展示客户统计
    viewFanDetail: false, // 是否查看粉丝详情
    exportAccountList: false, // 是否导出账号列表
    exportCustomerList: false, // 是否导出客户列表
    remark: null // 备注
  }
  invalidCustomerIds.value = []
  selectedAccountIds.value = []
  selectedChannelIds.value = []
  formRef.value.resetFields()
  emit('update:copyWorkOrderVisible', false)
}

const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        const res = await createTicket(form.value)
        if (res.status === 0) {
          ElMessage.success('工单创建成功')
          emit('refreshList')
          handleClose()
        }
      } catch (e) {
        console.log(e)
      }
      submitLoading.value = false
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="copyWorkOrderVisible"
      title="创建统计工单"
      :confirm-loading="submitLoading"
      width="50%"
      @close="handleClose"
      @confirm="handleSubmit"
      destroy-on-close
  >
    <el-form class="p-4" ref="formRef" :model="form" :rules="rules" @keyup.enter.prevent="handleSubmit">
      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="名称：" prop="name">
            <el-input v-model="form.name" :maxlength="25" placeholder="请输入" clearable/>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="访问密码：" prop="accessPassword">
            <el-input v-model="form.accessPassword" :maxlength="20" placeholder="不填写时，无需密码即可访问" clearable/>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="社媒账号：" prop="channelIds">
            <!--筛选账号-->
            <el-popover
                ref="popoverRef2"
                width="460"
                trigger="click"
                placement="bottom-start"
                @show="showChannelAccountPopover"
                @hide="hideChannelAccountPopover"
            >
              <template #reference>
                <div class="flex items-center">
                  <div v-if="form.channelIds.length > 0"
                       type="button"
                       class="flex items-center justify-center w-24 h-8 rounded cursor-pointer text-center !rounded-button whitespace-nowrap bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700 transition-all duration-300 ease-in-out shadow-lg"
                  >
                    <div class="">
                      <svg-icon :color="filterIconColor" icon-class="filter_fill" size="20px"/>
                    </div>
                    <span class="text-xs ml-1">选择账号</span>
                  </div>
                  <div v-else
                       class="flex items-center justify-center w-24 h-8 rounded border cursor-pointer whitespace-nowrap text-[#424242]"
                  >
                    <div class="">
                      <svg-icon :color="filterIconColor" icon-class="filter_fill" size="20px"/>
                    </div>
                    <span class="text-xs ml-1">选择账号</span>
                  </div>
                  <template v-if="form.channelIds.length > 0">
                    <span class="ml-2 text-xs">已选 {{ form.channelIds.length }}人</span>
                    <span v-if="invalidCustomerIds.length > 0" class="text-xs text-[#999999]">（无效{{ invalidCustomerIds.length }}人）</span>
                  </template>
                </div>
              </template>
              <div class="relative h-full">
                <div class="flex items-center ">
                  <div class="flex-1">筛选账号</div>
                </div>
                <div class="border-b mt-1"></div>

                <div class="w-ful flex border-b">
                  <div class="w-1/2 border-r">
                    <template v-if="fbAndInsAccountList.length > 0">
                      <div v-for="item in fbAndInsAccountList"
                           :key="item.id"
                           class="flex flex-col"
                      >
                        <div class="flex items-center w-full">
                          <div v-if="item.channelType === 'title'" class="flex items-center mt-2 text-[#999999]">
                            <span class="text-xs">{{ item.title }}</span>
                            <span class="text-xs">（{{ item.qty }}）</span>
                          </div>

                          <div class="w-full flex-1 cursor-pointer my-2 text-[#424242]" @click="toggleAccount(item)">
                            <span class="text-sm">{{ item.channelTypeName }}</span>
                          </div>
                          <div v-if="selectedAccountIds.includes(item.id)" class="mr-2">
                            <el-icon size="14" color="#5861FE">
                              <Check/>
                            </el-icon>
                          </div>
                        </div>
                        <div :class="`${item.border ? 'border-b' : ''}`"></div>
                      </div>
                    </template>
                    <template v-else>
                      <el-empty :image-size="50" description="暂无数据"/>
                    </template>
                  </div>

                  <div class="w-1/2">
                    <div class="p-1.5">
                      <el-input
                          v-model="channelName"
                          placeholder="请输入账号名称搜索"
                          prefix-icon="Search"
                          clearable
                          @input="getChannelList"
                      />
                    </div>
                    <!-- 全选复选框 -->
                    <div class="px-2 pb-1">
                      <el-checkbox
                          v-model="checkAllChannels"
                          :indeterminate="isIndeterminateChannels"
                          @change="handleCheckAllChannelsChange"
                      >
                        全选
                      </el-checkbox>
                    </div>
                    <el-scrollbar :height="140">
                      <div v-if="channelList.length > 0">
                        <div v-for="item in channelList"
                             :key="item.channelId"
                             class="flex items-center my-2 px-2"
                        >
                          <el-checkbox-group
                              v-model="selectedChannelIds"
                              @change="handleChannelGroupChange"
                          >
                            <el-checkbox :value="item.channelId"/>
                          </el-checkbox-group>

                          <!-- 账号名称 -->
                          <div class="flex items-center w-full ml-2">
                            <span class="flex-1 max-w-28 truncate">{{ item.channelName }}</span>
                            <!--状态-->
                            <div v-if="item?.channelAccountsStatus?.messengerStatus !== 1" class="ml-2 flex-shrink-0">
                              <el-tag size="small" type="info" round>无效</el-tag>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div v-else class="p-5">
                        <el-empty :image-size="50" description="暂无数据"/>
                      </div>
                    </el-scrollbar>
                  </div>
                </div>

                <div class="relative w-full h-10">
                  <div class="w-full flex justify-center absolute bottom-0 left-0">
                    <el-button plain @click="handleRestChannelAccount">重置</el-button>
                    <el-button style="margin-left: 40px;" type="primary" @click="handleFilterChannelAccount">确定</el-button>
                  </div>
                </div>
              </div>
            </el-popover>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="去重范围：" prop="deduplicationScope">
            <el-radio-group v-model="form.deduplicationScope" class="flex">
              <el-radio :value="0">所有客户(底粉库)</el-radio>
              <el-radio :value="1"> 仅限此工单</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="时间范围：" prop="timeRangeType">
            <div class="flex items-center space-x-1">
              <el-select v-model="form.timeRangeType" placeholder="请选择" clearable style="width: 150px;">
                <el-option label="全部" :value="0"/>
                <el-option label="近24小时" :value="1"/>
                <el-option label="近48小时" :value="2"/>
                <el-option label="近3天" :value="3"/>
                <el-option label="近7天" :value="4"/>
                <el-option label="近30天" :value="5"/>
                <el-option label="近3个月" :value="6"/>
                <el-option label="近6个月" :value="7"/>
                <el-option label="自定义" :value="8"/>
              </el-select>

              <div v-if="form.timeRangeType === 8" class="flex items-center">
                <el-date-picker
                    v-model="form.dataStartTime"
                    type="datetime"
                    placeholder="请选择"
                    value-format="YYYY-MM-DD hh:mm:ss"
                />
              </div>
            </div>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="24">
          <el-form-item label="权限：" prop="permission">
            <el-checkbox v-model="form.showCustomerStats">展示按客服统计</el-checkbox>
            <el-checkbox v-model="form.viewFanDetail">查看进粉明细</el-checkbox>
            <el-checkbox v-model="form.exportAccountList">导出帐号统计列表</el-checkbox>
            <el-checkbox v-model="form.exportCustomerList">导出客服统计列表</el-checkbox>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="24">
        <el-col :span="24">
          <el-form-item label="备注说明：" prop="permission">
            <el-input
                v-model="form.remark"
                type="textarea"
                placeholder="请输入备注信息"
                :rows="5"
                maxlength="500"
                show-word-limit
                resize="none"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </CustomDialog>
</template>
