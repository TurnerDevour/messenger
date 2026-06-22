<script setup>
import {staticFileUrl} from "@/utils/config.js";
import {exportTicketFanDetails, getTicketFanDetails} from "@/api/ticket.js";
import dayjs from "dayjs";
import {downloadExcel} from "@/utils/tools.js";

const props = defineProps({
  rowData: Object,
  detailVisible: Boolean,
})
const emit = defineEmits(['update:detailVisible'])

watch(() => props.detailVisible, (newVal) => {
  if (newVal) {
    let shareCode
    const urlParams = new URLSearchParams(window.location.search);
    const p = urlParams.get("p")
    if (p) {
      try {
        const payload = decodeQueryPayload(p)
        shareCode = payload?.shareCode ?? null
      } catch (e) {
        console.log("解码参数 p 失败:", e)
      }
    } else {
      shareCode = urlParams.get("shareCode") || null
    }

    queryForm.value.shareCode = shareCode
    queryForm.value.channelIds = [props.rowData?.channelId]
    getDataList()
  }
})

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

const formRef = ref(null)
const queryForm = ref({
  shareCode: null,
  channelIds: [],
  nickName: null,
  isNewFan: null,
  current: 1,
  size: 20
})

const total = ref(0)
const dataList = ref([])
const getDataList = async () => {
  try {
    const res = await getTicketFanDetails(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  }
}

// 导出数据
const handleExport = async () => {
  try {
    const res = await exportTicketFanDetails(queryForm.value)
    downloadExcel(res, `进粉明细-${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
  } catch (e) {
    console.log(e)
  }
}

const handleCurrentPage = (val) => {
  queryForm.value.current = val
  getDataList()
}

const handleCurrentSize = (val) => {
  queryForm.value.size = val
  getDataList()
}

const handleClose = () => {
  dataList.value = []
  emit('update:detailVisible', false)
}
</script>

<template>
  <CustomDialog
      :model-value="detailVisible"
      title="进粉明细"
      width="50%"
      :show-footer="false"
      @close="handleClose"
      destroy-on-close
  >
    <el-form class="p-4" ref="formRef" :model="queryForm" inline @keyup.enter="getDataList">
      <el-form-item label="客户昵称：">
        <el-input v-model.trim="queryForm.nickName" placeholder="请输入" clearable @clear="getDataList"/>
      </el-form-item>

      <el-form-item label="粉丝定义：">
        <el-select v-model="queryForm.isNewFan" placeholder="请选择" style="width: 150px;" clearable @change="getDataList">
          <el-option label="新粉" :value="1"></el-option>
          <el-option label="重粉" :value="0"></el-option>
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="getDataList">查询</el-button>
        <el-button plain @click="handleExport">导出数据</el-button>
      </el-form-item>
    </el-form>

    <div class="p-4">
      <el-table
          :data="dataList"
          border
          striped
          style="width: 100%;"
          :height="350"
      >
        <el-table-column align="center" type="index" label="序号" width="55"/>
        <el-table-column align="center" prop="csrName" label="客户昵称">
          <template #default="{row}">
            <div class="flex items-center">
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
                    :text="row.nickName"
                    :use-cell-width="true"
                    :offset="row?.duplicateFanStatus === 1 ? 100 : 56"
                    placement="top"
                />
              </div>

              <div v-if="row?.duplicateFanStatus === 1" class="text-stone-500 text-xs mr-1">
                <span class="p-0.5 border border-stone-400 rounded">重粉</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column align="center" prop="channelName" label="社媒帐号" show-overflow-tooltip/>
        <el-table-column align="center" prop="createdAt" label="进粉时间" show-overflow-tooltip>
          <template #default="{row}">
            <span>{{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm:ss') }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" prop="totalFansCount" label="粉丝定义" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.isNewFan === 1">新粉</span>
            <span v-if="row.isNewFan === 0">重粉</span>
          </template>
        </el-table-column>
      </el-table>

      <pagination
          class="flex justify-end mt-5"
          :total="total"
          :current-page="queryForm.current"
          :page-size="queryForm.size"
          layout="total, sizes, prev, pager, next, jumper"
          @update:currentPage="handleCurrentPage"
          @update:pageSize="handleCurrentSize"
      />
    </div>
  </CustomDialog>
</template>
