<script setup>
import {useRouter} from "vue-router";
import dayjs from 'dayjs';
import {getViolationPaymentRecordsPage} from "@/api/violation.js";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {getChannelPage} from "@/api/tenantInfo.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {staticFileUrl} from "@/utils/config.js";
import ChatRecordDrawer from "@/views/PreventOffBookDeals/violationPayment/drawer/ChatRecordDrawer.vue";


const router = useRouter();
const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 240,
})

const total = ref(0)
const dataList = ref([])
const loading = ref(false)
const queryForm = ref({
  accountId: null, // 客服名称
  channelId: null, // 社媒账号
  keyTxt: null,// 客户信息（用于模糊查询粉丝昵称和备注名）
  paymentType: null, // 收款类型: wechat_pay_qr, alipay_qr, crypto_wallet_qr, crypto_wallet_addr
  triggerTimeStart: null, // 触发时间-开始
  triggerTimeEnd: null, // 触发时间-结束
  current: 1,
  size: 20,
})
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getViolationPaymentRecordsPage(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
      console.log(dataList.value)
    }
    loading.value = false
  } catch (e) {
    console.log(e)
  }
}

// 获取客服账号列表 id
const subAccountList = ref([])
const getSubAccountList = async () => {
  const res = await getSubAccountPageApi({page: {current: 1, size: 9999}})
  if (res.status === 0) {
    subAccountList.value = res.data.records
  }
}

// 获取社媒账号列表
const channelType = ref('messenger')
const channelList = ref([])
const getChannelList = async () => {
  try {
    const res = await getChannelPage({
      current: 1,
      size: 9999,
      channelType: channelType.value,
    })
    if (res.status === 0) {
      channelList.value = res.data.records
    }
  } catch (e) {
    console.log(e)
  }
}

// 触发时间变化
const dateTriggerTimeRange = ref(null)
const handleTriggerTimeDateChange = (val) => {
  if (val) {
    queryForm.value.triggerTimeStart = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.triggerTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getDataList()
  } else {
    queryForm.value.triggerTimeStart = null
    queryForm.value.triggerTimeEnd = null
    getDataList()
  }
}

// 收款白名单
const handleWhiteList = () => {
  router.push({
    name: 'paymentWhitelist'
  })
}

// 查看对话
const conversationDrawer = ref(false)
const conversationData = ref(null)
const handleConversation = (row) => {
  conversationData.value = row
  conversationDrawer.value = true
}

const withVNode = (data) => {
  return h(
      'div',
      {
        style: {color: '#FFFFFF', width: '300px', textAlign: 'left', display: 'inline-block', whiteSpace: 'normal', wordBreak: 'break-all',}
      },
      [
        h('span', data.cellValue)
      ]
  )
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getDataList()
}

onMounted(() => {
  getSubAccountList()
  getChannelList()
  getDataList()
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div class="p-4">
      <div ref="pageControlsRef">
        <el-form :model="queryForm" inline @keyup.enter="getDataList">
          <el-form-item label="客服名称：">
          <el-select
              v-model="queryForm.accountId"
              placeholder="请选择"
              clearable
              style="width: 150px;"
              @change="getDataList"
          >
            <el-option
                v-for="item in subAccountList"
                :key="item.id"
                :label="item.employeeName"
                :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="社媒账号：">
          <el-select
              v-model="channelType"
              placeholder="请选择"
              style="width: 120px;"
              @change="getChannelList"
          >
            <el-option label="Facebook" value="messenger"/>
            <el-option label="Instagram" value="instagram"/>
          </el-select>
          <el-select
              v-model="queryForm.channelId"
              filterable
              placeholder="请选择"
              style="width: 200px;"
              clearable
              @change="getDataList"
          >
            <el-option
                v-for="item in channelList"
                :key="item.channelId"
                :label="item.channelName"
                :value="item.channelId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="客户信息：">
          <el-input
              v-model="queryForm.keyTxt"
              placeholder="请输入"
              style="width: 120px;"
              clearable
              @change="getDataList"
          />
        </el-form-item>
        <el-form-item label="收款类型：">
          <el-select
              v-model="queryForm.paymentType"
              placeholder="请选择"
              clearable
              style="width: 150px;"
              @change="getDataList"
          >
            <el-option label="微信二维码" value="wechat_pay_qr"/>
            <el-option label="支付宝二维码" value="alipay_qr"/>
            <el-option label="加密钱包二维码" value="crypto_wallet_qr"/>
            <el-option label="加密钱包地址" value="crypto_wallet_addr"/>
          </el-select>
        </el-form-item>
        <el-form-item label="触发时间：">
          <el-date-picker
              v-model="dateTriggerTimeRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              placeholder="请选择"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleTriggerTimeDateChange"
              style="width: 260px;"
          />
        </el-form-item>
          <el-form-item>
            <el-button color="#5861FE" @click="getDataList">查询</el-button>
            <el-button color="#5861FE" @click="handleWhiteList">收款白名单</el-button>
          </el-form-item>
        </el-form>
      </div>

      <div ref="tableWrapperRef">
        <el-table
            ref="tableRef"
            :data="dataList"
            v-loading="loading"
            :height="tableViewHeight"
            border
            style="width: 100%;"
            show-overflow-tooltip
        >
        <el-table-column fixed align="center" type="index" label="序号" width="55"/>
        <el-table-column align="center" prop="msgContent" label="疑似违规内容" :tooltip-formatter="withVNode">
          <template #default="{row}">
            <el-image
                v-if="row.imageUrl"
                :src="staticFileUrl+row.imageUrl"
                :preview-src-list="[staticFileUrl+row.imageUrl]"
                :zoom-rate="1.2"
                :max-scale="7"
                :min-scale="0.2"
                show-progress
                style="width: 80px; "
                preview-teleported
                hide-on-click-modal
                fit="cover"
            />
            <span v-else>{{ row.msgContent }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" prop="employeeName" label="客服名称" width="130"/>
        <el-table-column align="center" label="社媒帐号" prop="channelName" width="150" show-overflow-tooltip/>
        <el-table-column align="center" label="社媒渠道" prop="channelType" width="150" show-overflow-tooltip>
          <template #default="{row}">
            <span v-if="row.channelType === 'messenger'">Facebook</span>
            <span v-else-if="row.channelType === 'instagram'">Instagram</span>
          </template>
        </el-table-column>
        <el-table-column align="center" label="客户信息" prop="cusNickName" width="150" show-overflow-tooltip>
          <template #default="{row}">
            <span>{{ row.remarkName || row.nickName }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" label="收款类型" prop="paymentType" width="130" show-overflow-tooltip>
          <template #default="{row}">
            <span v-if="row.paymentType === 'wechat_pay_qr'">微信二维码</span>
            <span v-else-if="row.paymentType === 'alipay_qr'">支付宝二维码</span>
            <span v-else-if="row.paymentType === 'crypto_wallet_qr'">加密钱包二维码</span>
            <span v-else-if="row.paymentType === 'crypto_wallet_addr'">加密钱包地址</span>
          </template>
        </el-table-column>
        <el-table-column fixed="right" align="center" label="触发时间" prop="triggerTime" width="180" show-overflow-tooltip/>
        <el-table-column fixed="right" align="center" label="操作" width="100">
          <template #default="{row}">
            <el-link type="primary" underline="never" @click="handleConversation(row)">查看对话</el-link>
          </template>
        </el-table-column>
        </el-table>
      </div>

      <div ref="tableFooterRef">
        <pagination
            class="fle justify-end mt-1.5"
            :total="total"
            :current-page="queryForm.current"
            :page-size="queryForm.size"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>
    </div>

    <ChatRecordDrawer
        :drawer="conversationDrawer"
        :row-data="conversationData"
        @update:drawer="conversationDrawer=$event"
    />
  </div>
</template>