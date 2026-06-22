<script setup>
import {accessTicketAuth, checkTicketPassword, exportTicketChannelAccountStats, exportTicketCsrStats, getCsrList, getTicketChannelAccounts, getTicketChannelAccountStats, getTicketCsrStats, getTicketOverview, getTicketTrend} from "@/api/ticket.js";
import {ElMessageBox} from "element-plus";
import {staticFileUrl} from "@/utils/config.js";
import DetailDialog from "@/views/statistics/workOrder/dialog/DetailDialog.vue";
import {useTicketStore} from "@/store/modules/useTicketStore.js";
import {Check, Upload, Warning} from "@element-plus/icons-vue";
import {downloadExcel} from "@/utils/tools.js";
import useEchartsLineChart from "@/hooks/useEchartsLineChart.js";
import dayjs from "dayjs";
import SvgIcon from "@/components/SvgIcon/index.vue";

const ticketStore = useTicketStore()
const {chartDomRef, renderLineChart, showLoading, hideLoading} = useEchartsLineChart()

const queryForm = ref({
  shareCode: null,
  startTime: null,
  endTime: null,
  csrAccountId: null,
  channelIds: []
})

const getDataList = async () => {
  await getSubAccountList()
  await getStatisticsOverview()
  await getStatisticsTrend()
  await getChannelAccountStatistics()
  if (ticketStore.ticketInfo?.showCustomerStats) {
    await getCsrAccountStatistics()
  }
}

const fromUrlSafeBase64 = (s) => {
  if (!s) return "";
  let base64 = String(s).replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4;
  if (pad) base64 += "=".repeat(4 - pad);
  return base64;
};

const decodeQueryPayload = (p) => {
  const base64 = fromUrlSafeBase64(p);
  const json = decodeURIComponent(atob(base64));
  return JSON.parse(json);
};

// 工单密码校验
const hasPassword = ref(null)
const handleCheckTicketPassword = async () => {
  const urlParams = new URLSearchParams(window.location.search);

  let shareCode = null
  let pwd = null
  let handle = null

  const p = urlParams.get("p")
  if (p) {
    try {
      const payload = decodeQueryPayload(p)
      shareCode = payload?.shareCode ?? null
      pwd = payload?.pwd ?? null
      handle = payload?.handle ?? null
    } catch (e) {
      console.log("解码参数 p 失败:", e)
    }
  } else {
    shareCode = urlParams.get("shareCode") || null
  }

  queryForm.value.shareCode = shareCode

  // shareCode、pwd、handle 都不为空：跳过弹窗，直接授权拿 token
  if (shareCode && pwd && handle) {
    try {
      const res = await accessTicketAuth({
        shareCode,
        password: pwd
      })
      if (res.status === 0) {
        ticketStore.ticketToken = res.data?.accessToken
        ticketStore.ticketInfo = res.data?.ticketInfo
        await getDataList()
      }
    } catch (e) {
      console.log(e)
    }
    return
  }


  try {
    const res = await checkTicketPassword({
      shareCode: queryForm.value.shareCode
    })
    if (res.status === 0) {
      hasPassword.value = res.data.hasPassword

      await handleAccessTicketAuth()
    }
  } catch (e) {
    console.log(e)
  }
}

// 访问工单授权
const handleAccessTicketAuth = async () => {
  if (ticketStore.ticketToken) {
    await getDataList()
    return
  }

  if (hasPassword.value) {
    ElMessageBox.prompt('请输入密码：', '提示', {
      confirmButtonText: '确认',
      closeOnClickModal: false,
      closeOnPressEscape: false,
      closeOnHashChange: false,
      showCancelButton: false,
      showClose: false,
      inputType: 'password',
      modalClass: 'custom-message-box-modal',
      beforeClose: async (action, instance, done) => {
        if (action !== 'confirm') {
          done()
          return
        }
        instance.inputErrorMessage = ''

        const password = instance.inputValue
        if (!password) {
          instance.inputErrorMessage = '密码不能为空'
          return
        }

        try {
          const res = await accessTicketAuth({
            shareCode: queryForm.value.shareCode,
            password
          })

          if (res.status === 0) {
            ticketStore.ticketToken = res.data?.accessToken
            ticketStore.ticketInfo = res.data?.ticketInfo
            done()
            await getDataList()
          } else {
            instance.inputErrorMessage = res.errorMsg
          }
        } catch (e) {
          instance.inputErrorMessage = '密码校验失败，请重试'
        }
      }
    })
  } else {
    try {
      const res = await accessTicketAuth({
        shareCode: queryForm.value.shareCode,
        password: null
      })
      if (res.status === 0) {
        ticketStore.ticketToken = res.data?.accessToken
        ticketStore.ticketInfo = res.data?.ticketInfo
        await getDataList()
      }
    } catch (e) {
      console.log(e)
    }
  }
}

// 获取客服账号列表 id
const subAccountList = ref([])
const getSubAccountList = async () => {
  const res = await getCsrList()
  if (res.status === 0) {
    subAccountList.value = res.data
  }
}

// 获取工单统计概览
const statisticsOverview = ref({})
const getStatisticsOverview = async () => {
  try {
    const res = await getTicketOverview(queryForm.value)
    if (res.status === 0) {
      statisticsOverview.value = res.data
    }
  } catch (e) {
    console.log(e)
  }
}

// 获取工单统计趋势数据
const getStatisticsTrend = async () => {
  try {
    await showLoading({text: '加载中...'});

    const res = await getTicketTrend(queryForm.value)
    if (res.status === 0) {
      const trendData = res.data || []

      await renderLineChart(buildTrendLineChartOption(trendData))
    }
  } catch (e) {
    console.log(e)
  } finally {
    hideLoading()
  }
}

// 社媒账号进粉统计
const channelLoading = ref(false)
const channelPageNum = ref(1)
const channelPageSize = ref(20);
const channelAccountStatisticsTotal = ref(0)
const channelAccountStatisticsList = ref([])
const getChannelAccountStatistics = async () => {
  channelLoading.value = true
  try {
    const res = await getTicketChannelAccountStats({
      ...queryForm.value,
      current: channelPageNum.value,
      size: channelPageSize.value
    })
    if (res.status === 0) {
      channelAccountStatisticsList.value = res.data.records || []
      channelAccountStatisticsTotal.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    channelLoading.value = false
  }
}
const handleChannelAccountCurrentPage = (val) => {
  channelPageNum.value = val
  getChannelAccountStatistics()
}

// 客服账号进粉统计
const csrLoading = ref(false)
const csrPageNum = ref(1)
const csrPageSize = ref(20);
const csrAccountStatisticsTotal = ref(0)
const csrAccountStatisticsList = ref([])
const getCsrAccountStatistics = async () => {
  csrLoading.value = true
  try {
    const res = await getTicketCsrStats({
      ...queryForm.value,
      current: csrPageNum.value,
      size: csrPageSize.value
    })
    if (res.status === 0) {
      csrAccountStatisticsList.value = res.data.records || []
      csrAccountStatisticsTotal.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    csrLoading.value = false
  }
}
const handleCsrCurrentPage = (val) => {
  csrPageNum.value = val
  getChannelAccountStatistics()
}

const dateRange = ref(null)
const handleDateChange = (value) => {
  if (value && value.length === 2) {
    queryForm.value.startTime = value[0]
    queryForm.value.endTime = value[1]
  } else {
    queryForm.value.startTime = null
    queryForm.value.endTime = null
  }

  getDataList()
}

const detailRowData = ref(null)
const detailVisible = ref(false)
const handleDetail = (row) => {
  detailRowData.value = row
  detailVisible.value = true
}

const buildTrendLineChartOption = (trendData) => {
  const xData = trendData.map(item => item.timeRange)
  const totalFansCountData = trendData.map(item => item.totalFansCount)
  const newFansCountData = trendData.map(item => item.newFansCount)

  return {
    title: {
      show: false
    },
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      bottom: 5,
      data: ['总接待量', '新进客户']
    },
    grid: {
      left: '3%',
      right: '3%',
      bottom: 60,
      top: 20,
    },
    xAxis: {
      type: 'category',
      data: xData
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '总接待量',
        type: 'line',
        stack: 'Total',
        data: totalFansCountData
      },
      {
        name: '新进客户',
        type: 'line',
        stack: 'Total',
        data: newFansCountData
      }
    ]
  }
}

// 社媒账号筛选相关
const filterIconColor = computed(() => {
  return queryForm.value.channelIds.length > 0 ? '#5861FE' : '#999999'
})
const popoverRef2 = ref()
const fbAndInsAccountList = ref([])
const selectedAccountIds = ref([0])
const channelName = ref(null)
const filterchannelList = ref([])
// 筛选账号
const getAllChannelAccountCount = () => {
  fbAndInsAccountList.value = [
    {
      id: 0,
      channelType: 'all',
      channelTypeName: '所有社媒账号',
    },
    {
      id: 1,
      channelType: 'messenger',
      channelTypeName: 'Facebook',
      icon: 'facebook'
    },
    {
      id: 2,
      channelType: 'instagram',
      channelTypeName: 'Instagram',
      icon: 'instagram'
    },
  ]
  selectedAccountIds.value = [0]
}
// 获取社媒账号列表
const channelList = ref([])
const getChannelList = async (opts = {}) => {
  const {skipInitSelectAll = false} = opts

  try {
    const res = await getTicketChannelAccounts()
    if (res.status === 0) {
      channelList.value = res.data

      if (
          !skipInitSelectAll &&
          selectedAccountIds.value.length === 1 &&
          selectedAccountIds.value[0] === 0
      ) {
        selectedChannelIds.value = channelList.value.map(i => i.channelId)
        checkAllChannels.value = true
        isIndeterminateChannels.value = false
      }

      updateFilterChannelList()
    }
  } catch (e) {
    console.log(e)
  }
}
// 选择社媒账号类型
const toggleAccount = (item) => {
  if (item.id === 0) {
    selectedAccountIds.value = [0]
    updateFilterChannelList()
    return
  }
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
  updateFilterChannelList()
}
// 选择社媒账号类型时的联动逻辑
const updateFilterChannelList = () => {
  let list = []
  if (selectedAccountIds.value.includes(0)) {
    list = channelList.value.slice()
  } else {
    const types = []
    if (selectedAccountIds.value.includes(1)) types.push('messenger')
    if (selectedAccountIds.value.includes(2)) types.push('instagram')

    if (types.length === 0) {
      list = []
    } else {
      list = channelList.value.filter(i => types.includes(i.channelType))
    }
  }

  const keyword = (channelName.value || '').trim()
  if (keyword) {
    const escaped = keyword.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')
    const reg = new RegExp(escaped, 'i') // 不区分大小写
    list = list.filter(i => reg.test(i.channelName || ''))
  }

  filterchannelList.value = list

  const total = filterchannelList.value.length

  if (total === 0) {
    selectedChannelIds.value = []
    checkAllChannels.value = false
    isIndeterminateChannels.value = false
    return
  }

  const validIds = new Set(filterchannelList.value.map(i => i.channelId))
  selectedChannelIds.value = selectedChannelIds.value.filter(channelId =>
      validIds.has(channelId)
  )

  const selectedLen = selectedChannelIds.value.length
  checkAllChannels.value = selectedLen === total
  isIndeterminateChannels.value = selectedLen > 0 && selectedLen < total
}
const syncCheckStateBySelected = () => {
  const total = filterchannelList.value.length
  if (total === 0) {
    checkAllChannels.value = false
    isIndeterminateChannels.value = false
    return
  }

  const validIds = new Set(filterchannelList.value.map(i => i.channelId))
  const selectedLen = selectedChannelIds.value.filter(id => validIds.has(id)).length

  checkAllChannels.value = selectedLen === total
  isIndeterminateChannels.value = selectedLen > 0 && selectedLen < total
}
// 显示账号筛选弹窗
const showChannelAccountPopover = async () => {
  getAllChannelAccountCount()

  const hasEcho = Array.isArray(queryForm.value.channelIds) && queryForm.value.channelIds.length > 0

  selectedChannelIds.value = hasEcho ? [...queryForm.value.channelIds] : []

  await getChannelList({skipInitSelectAll: hasEcho})

  updateFilterChannelList()
  syncCheckStateBySelected()
}
// 搜索社媒账号
const handleSearchChannelAccount = () => {
  updateFilterChannelList()
}

const selectedChannelIds = ref([]) // 选择的社媒账号id
const checkAllChannels = ref(false) // 全选社媒账号
const isIndeterminateChannels = ref(false) // 是否是半选状态
const handleCheckAllChannelsChange = (val) => {
  if (val) {
    selectedChannelIds.value = filterchannelList.value.map(i => i.channelId)
  } else {
    selectedChannelIds.value = []
  }
  isIndeterminateChannels.value = false
}
const handleChannelGroupChange = (val) => {
  const total = filterchannelList.value.length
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
const invalidCount = ref(0) // 本次选择的无效账号数量
const handleRestChannelAccount = () => {
  selectedAccountIds.value = [0]
  channelName.value = null
  selectedChannelIds.value = []
  checkAllChannels.value = false
  isIndeterminateChannels.value = false

  queryForm.value.channelIds = []
  invalidCount.value = 0

  getChannelList()
  getDataList()

  popoverRef2.value.hide()
}
// 应用账号筛选
const handleFilterChannelAccount = () => {

  const selectedSet = new Set(selectedChannelIds.value)
  invalidCount.value = filterchannelList.value.reduce((count, item) => {
    if (selectedSet.has(item.channelId) && item?.channelAccountsStatus?.messengerStatus !== 1) return count + 1
    return count
  }, 0)

  queryForm.value.channelIds = [...selectedChannelIds.value]

  getDataList()

  popoverRef2.value.hide()
}

// 导出社媒账号列表
const handleExportChannelAccount = async () => {
  try {
    const res = await exportTicketChannelAccountStats({
      ...queryForm.value,
      current: channelPageNum.value,
      size: 9999
    })
    downloadExcel(res, `社媒账号进粉统计-${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
  } catch (e) {
    console.log(e)
  }
}

// 导出客服账号列表
const handleExportCsrAccount = async () => {
  try {
    const res = await exportTicketCsrStats({
      ...queryForm.value,
      current: csrPageNum.value,
      size: 9999
    })
    downloadExcel(res, `客服账号进粉统计-${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
  } catch (e) {
    console.log(e)
  }
}


onMounted(() => {
  console.log('1212')
  handleCheckTicketPassword()
})
</script>

<template>
  <div class="relative h-screen">
    <div class="w-full h-16 flex items-center border-b px-10 bg-white z-0">
      <div class="flex items-center flex-1">
        <img class="w-10 h-10" src="@/assets/images/logo.webp" alt=""/>
        <h1 class="ml-1 text-primary text-lg font-bold">Messenger-Scrm</h1>
      </div>

      <div class="">工单编码：{{ ticketStore.ticketInfo?.ticketCode }}</div>
    </div>
    <div class="absolute top-0 right-0 left-0 bottom-0 w-full p-4 overflow-auto  mt-16">
      <div class="border rounded py-2 px-8">
        <el-form :model="queryForm" inline>
          <el-form-item label="时间：">
            <el-date-picker
                v-model="dateRange"
                type="datetimerange"
                value-format="YYYY-MM-DD HH:mm:ss"
                placeholder="请选择"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                @change="handleDateChange"
            />
          </el-form-item>

          <el-form-item label="社媒账号：" prop="channelIds">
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
                  <template v-if="queryForm.channelIds.length > 0">
                    <div class="flex items-center border justify-center min-w-24 h-8 rounded cursor-pointer text-center !rounded-button whitespace-nowrap text-primary">
                      <div class="">
                        <svg-icon :color="filterIconColor" icon-class="filter_fill" size="20px"/>
                      </div>
                      <span class="text-xs ml-1">已选 [{{ queryForm.channelIds.length }}]个</span>
                    </div>
                    <span v-if="invalidCount > 0" class="ml-2 text-xs text-gray-500 cursor-pointer">其中无效 {{ invalidCount }}人</span>
                  </template>
                  <div v-else class="flex items-center justify-center min-w-24 h-8 rounded border cursor-pointer whitespace-nowrap text-[#424242]">
                    <div class="">
                      <svg-icon :color="filterIconColor" icon-class="filter_fill" size="20px"/>
                    </div>
                    <span class="text-xs ml-1">选择账号</span>
                  </div>
                </div>
              </template>

              <div class="relative h-full">
                <div class="flex items-center ">
                  <div class="flex-1">筛选账号</div>
                </div>
                <div class="border-b mt-1"></div>

                <div class="w-ful flex border-b">
                  <div class="relative w-1/2 border-r">
                    <template v-if="fbAndInsAccountList.length > 0">
                      <div v-for="item in fbAndInsAccountList"
                           :key="item.id"
                           class="flex flex-col"
                      >
                        <div class="flex items-center w-full">
                          <div class="w-full flex items-center flex-1 cursor-pointer my-2 text-[#424242]" @click="toggleAccount(item)">
                            <span class="text-sm ml-1">{{ item.channelTypeName }}</span>
                          </div>
                          <div v-if="selectedAccountIds.includes(item.id)" class="mr-2">
                            <el-icon size="14" color="#5861FE">
                              <Check/>
                            </el-icon>
                          </div>
                        </div>
                      </div>
                    </template>
                    <template v-else>
                      <el-empty :image-size="50" description="暂无数据"/>
                    </template>

                    <div class="absolute bottom-2 flex items-center">
                      <el-icon :size="14" color="#999999" class="mr-1">
                        <Warning/>
                      </el-icon>
                      <el-text type="info" size="small">私信跟评论会自动去重合并</el-text>
                    </div>
                  </div>

                  <div class="w-1/2">
                    <div class="p-1.5">
                      <el-input
                          v-model="channelName"
                          placeholder="请输入社媒账号名称搜索"
                          prefix-icon="Search"
                          clearable
                          @input="handleSearchChannelAccount"
                      />
                    </div>
                    <!-- 全选复选框 -->
                    <div class="px-2 pb-1">
                      <el-checkbox
                          v-model="checkAllChannels"
                          :indeterminate="isIndeterminateChannels"
                          @change="handleCheckAllChannelsChange"
                      >全选
                      </el-checkbox>
                    </div>
                    <el-scrollbar :height="140">
                      <div v-if="filterchannelList.length > 0">
                        <div v-for="item in filterchannelList"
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
                  <div class="w-full absolute bottom-0 left-0 flex items-center">
                    <span class="flex flex-shrink-0">已选：{{ selectedChannelIds.length }}</span>
                    <div class="w-full flex justify-center -ml-12">
                      <el-button plain @click="handleRestChannelAccount">重置</el-button>
                      <el-button style="margin-left: 40px;" type="primary" @click="handleFilterChannelAccount">确定</el-button>
                    </div>
                  </div>
                </div>
              </div>
            </el-popover>
          </el-form-item>

          <el-form-item label="客服：">
            <el-select
                v-model="queryForm.csrAccountId"
                placeholder="请选择客服"
                clearable
                style="width: 200px;"
                @change="getDataList"
            >
              <el-option
                  v-for="item in subAccountList"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
              />
            </el-select>
          </el-form-item>

          <el-form-item>
            <el-button type="primary" @click="getDataList">查询</el-button>
          </el-form-item>
        </el-form>
      </div>

      <div class="grid grid-cols-4 gap-10 mt-4">
        <!--总接待客户数-->
        <div class="flex items-center border rounded px-10 py-3">
          <div class="">
            <img class="w-10 h-10" src="@/assets/images/reception_customer.png" alt=""/>
          </div>
          <div class="flex flex-col justify-center">
            <div class="text-sm text-gray-400 ml-4">总接待客户数</div>
            <div class="text-2xl ml-4">{{ statisticsOverview.totalFansCount || 0 }}</div>
          </div>
        </div>
        <!--新进客户数-->
        <div class="flex items-center border rounded px-10 py-3">
          <div class="">
            <img class="w-10 h-10" src="@/assets/images/new_customer.png" alt=""/>
          </div>
          <div class="flex flex-col justify-center">
            <div class="text-sm text-gray-400 ml-4">新进客户数</div>
            <div class="text-2xl ml-4">{{ statisticsOverview.newFansCount || 0 }}</div>
          </div>
        </div>
        <!--重复客户数-->
        <div class="flex items-center border rounded px-10 py-3">
          <div class="">
            <img class="w-10 h-10" src="@/assets/images/repeat_customer.png" alt=""/>
          </div>
          <div class="flex flex-col justify-center">
            <div class="text-sm text-gray-400 ml-4">重复客户数</div>
            <div class="text-2xl ml-4">{{ statisticsOverview.duplicateFansCount || 0 }}</div>
          </div>
        </div>
        <!--线索有效率-->
        <div class="flex items-center border rounded px-10 py-3">
          <div class="">
            <img class="w-10 h-10" src="@/assets/images/club_rate.png" alt=""/>
          </div>
          <div class="flex flex-col justify-center">
            <div class="text-sm text-gray-400 ml-4">线索有效率</div>
            <div class="text-2xl ml-4">
              <span v-if="statisticsOverview.totalFansCount && statisticsOverview.newFansCount">{{ ((statisticsOverview.newFansCount / statisticsOverview.totalFansCount) * 100).toFixed(2) }}%</span>
              <span v-else>0</span>
            </div>
          </div>
        </div>
      </div>

      <!--进粉趋势分析-->
      <div class="border rounded mt-4">
        <div class="border-b py-2 bg-[#F9F9F9]">
          <span class="px-4">进粉趋势分析</span>
        </div>
        <div ref="chartDomRef" class="w-full h-64"></div>
      </div>

      <!--社媒帐号进粉统计-->
      <div class="w-full">
        <div class="w-full border rounded mt-4">
          <div class="w-full py-2 px-4 bg-[#F9F9F9] flex">
            <span class="flex-1">社媒帐号进粉统计</span>
            <el-link type="primary" v-if="ticketStore.ticketInfo?.exportAccountList" :icon="Upload" underline="never" @click="handleExportChannelAccount">导出列表</el-link>
          </div>

          <el-table
              v-loading="channelLoading"
              :data="channelAccountStatisticsList"
              border
              striped
              style="width: 100%;"
              :height="300"
          >
            <el-table-column align="center" type="index" label="序号" width="55"/>
            <el-table-column align="center" prop="channelName" label="社媒账号" show-overflow-tooltip>
              <template #default="{row}">
                <div class="flex items-center flex-1">
                  <div>
                    <el-image
                        class="w-8 h-8 rounded-full mr-2"
                        :src="staticFileUrl+row.avatar"
                        alt=""
                    >
                      <template #error>
                        <img class="w-8 h-8 rounded-full mr-2" src="@/assets/images/avatar.png" alt=""/>
                      </template>
                    </el-image>
                  </div>
                  <OverflowTooltip
                      :text="row.channelName"
                      :use-cell-width="true"
                      :offset="row?.duplicateFanStatus === 1 ? 100 : 56"
                      placement="top"
                  />
                </div>
              </template>
            </el-table-column>
            <el-table-column align="center" prop="accountName" label="社媒渠道" show-overflow-tooltip>
              <template #default="{row}">
                <div v-if="row.channelType === 'instagram'" class="flex items-center justify-center">
                  <!-- <img class="w-4 h-4" src="@/assets/images/instagram2.png" alt=""/>-->
                  <span class="ml-2">Instagram</span>
                </div>
                <div v-else-if="row.channelType === 'messenger'" class="flex items-center justify-center">
                  <!--<img class="w-4 h-4" src="@/assets/images/messenger2.png" alt=""/>-->
                  <span class="ml-2">Facebook</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column align="center" prop="oauthStatus" label="帐号状态" show-overflow-tooltip>
              <template #default="{row}">
                <el-tag effect="dark" type="success" v-if="row?.channelAccountsStatus?.messengerStatus === 1">授权有效</el-tag>
                <el-tag effect="dark" type="info" v-else>授权无效</el-tag>
              </template>
            </el-table-column>
            <el-table-column align="center" prop="newFansCount" label="新进客户数" show-overflow-tooltip/>
            <el-table-column align="center" prop="duplicateFansCount" label="重复客户数" show-overflow-tooltip/>
            <el-table-column align="center" prop="totalFansCount" label="接待总数" show-overflow-tooltip/>
            <el-table-column v-if="ticketStore.ticketInfo?.viewFanDetail" align="center" label="操作" show-overflow-tooltip>
              <template #default="{row}">
                <el-link type="primary" underline="never" @click="handleDetail(row)">进粉明细</el-link>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <pagination
            class="flex justify-end mt-5"
            :total="channelAccountStatisticsTotal"
            :current-page="channelPageNum"
            :page-size="channelPageSize"
            @update:currentPage="handleChannelAccountCurrentPage"
        />
      </div>

      <!--客服进粉统计-->
      <div class="" v-if="ticketStore.ticketInfo?.showCustomerStats">
        <div class="border rounded mt-4">
          <div class="w-full py-2 px-4 bg-[#F9F9F9] flex">
            <span class="flex-1">客服进粉统计</span>
            <el-link type="primary" v-if="ticketStore.ticketInfo?.exportCustomerList" :icon="Upload" underline="never" @click="handleExportCsrAccount">导出列表</el-link>
          </div>

          <el-table
              v-loading="csrLoading"
              :data="csrAccountStatisticsList"
              border
              striped
              style="width: 100%;"
              :height="300"
          >
            <el-table-column align="center" type="index" label="序号" width="55"/>
            <el-table-column align="center" prop="csrName" label="帐号" show-overflow-tooltip/>
            <el-table-column align="center" prop="newFansCount" label="新进客户数" show-overflow-tooltip/>
            <el-table-column align="center" prop="duplicateFansCount" label="重复客户数" show-overflow-tooltip/>
            <el-table-column align="center" prop="totalFansCount" label="接待总数" show-overflow-tooltip/>
          </el-table>
        </div>

        <pagination
            class="flex justify-end mt-5"
            :total="csrAccountStatisticsTotal"
            :current-page="csrPageNum"
            :page-size="csrPageSize"
            @update:currentPage="handleCsrCurrentPage"
        />
      </div>
    </div>

    <DetailDialog
        :row-data="detailRowData"
        :detail-visible="detailVisible"
        @update:detailVisible="detailVisible=$event"
    />
  </div>
</template>

<style scoped lang="scss">
:deep(.el-form-item--default) {
  margin-bottom: 0;
}
</style>

<style>
.custom-message-box-modal {
  background-color: #b8b8b8 !important;
}
</style>

