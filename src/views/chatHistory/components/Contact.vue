<script setup lang="js">
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {staticFileUrl} from "@/utils/config.js";
import {getFacebookPage} from "@/api/facebookPage.js";
import {useChatRecordStore} from "@/store/modules/useChatRecordStore.js";
import {debounce} from "@/utils/tools.js";

const {tableHeight} = useTableHeight()
const pageControlsRef = ref()
const scrollWrapperRef = ref()
const segmentedValue = ref('customer');
const {availableHeight: contactScrollHeight} = useAvailableHeight(tableHeight, [segmentedValue], {
  containerRef: scrollWrapperRef,
  observeRefs: [pageControlsRef],
  minHeight: 180,
})
const chatRecordStore = useChatRecordStore()

const segmentedOptions = [
  {label: '按客服搜索', value: 'customer'},
  {label: '按主页搜索', value: 'fbPage'},
];
const handleSegmentedChange = (value) => {
  segmentedValue.value = value;

  if (value === 'customer') {
    querySubAccount.value.employeeName = null;
    getSubAccountList()
  } else if (value === 'fbPage') {
    queryLineAccount.value.name = null;
    getLineAccountList()
  }
};

// 获取客服账号列表 id
const subAccountList = ref([])
let latestSubAccountRequestId = 0
const querySubAccount = ref({
  employeeName: null,
  page: {
    current: 1,
    size: 9999
  }
})
const getSubAccountList = async () => {
  const requestId = ++latestSubAccountRequestId

  try {
    const res = await getSubAccountPageApi(querySubAccount.value)
    if (requestId !== latestSubAccountRequestId) return

    if (res.status === 0) {
      const records = Array.isArray(res.data?.records) ? res.data.records : []
      subAccountList.value = records
      chatRecordStore.setCustomerAccount(records[0] || null); // 默认选中第一个客服账号
    }
  } catch (e) {
    if (requestId !== latestSubAccountRequestId) return

    subAccountList.value = []
    chatRecordStore.setCustomerAccount(null); // 清空选中的客服账号
    console.log(e)
  }
}

const debouncedGetSubAccountList = debounce(() => {
  getSubAccountList()
}, 300)

// 处理客服账号点击事件
const handleCustomerClick = (item) => {
  chatRecordStore.setCustomerAccount(item);
}

// 获取主页列表
const lineAccountList = ref([])
let latestLineAccountRequestId = 0
const queryLineAccount = ref({
  name: null, // 昵称
  current: 1,
  pageSize: 9999

})
const getLineAccountList = async () => {
  const requestId = ++latestLineAccountRequestId

  try {
    const res = await getFacebookPage(queryLineAccount.value)
    if (requestId !== latestLineAccountRequestId) return

    if (res.status === 0) {
      const records = Array.isArray(res.data?.records) ? res.data.records : []
      lineAccountList.value = records
      chatRecordStore.setLineAccount(records[0] || null)
    }
  } catch (e) {
    if (requestId !== latestLineAccountRequestId) return

    lineAccountList.value = []
    chatRecordStore.setLineAccount(null); // 清空选中的LINE账号
    console.log(e)
  }
}

const debouncedGetLineAccountList = debounce(() => {
  getLineAccountList()
}, 300)

// 处理LINE账号点击事件
const handleLineClick = (item) => {
  chatRecordStore.setLineAccount(item)
}

onMounted(() => {
  getSubAccountList()
});
</script>

<template>
  <div class="w-[20%] border-r border-gray-200">
    <div ref="pageControlsRef">
      <div class="px-3 mt-3">
        <el-segmented v-model="segmentedValue" :options="segmentedOptions" block @change="handleSegmentedChange"/>
      </div>

      <div class="px-3 my-3">
        <el-input v-if="segmentedValue === 'customer'" v-model="querySubAccount.employeeName" placeholder="请输入客服名称称搜索" prefix-icon="Search" clearable @input="debouncedGetSubAccountList"/>
        <el-input v-if="segmentedValue === 'fbPage'" v-model="queryLineAccount.name" placeholder="请输入昵称搜索" prefix-icon="Search" clearable @input="debouncedGetLineAccountList"/>
      </div>
    </div>

    <div ref="scrollWrapperRef">
      <el-scrollbar v-if="segmentedValue === 'customer'" :height="contactScrollHeight">
        <template v-if="subAccountList.length > 0">
        <div v-for="item in subAccountList"
             :key="item.id"
             :class="`border-t last:border-b py-2 px-3 w-full cursor-pointer ${chatRecordStore.customerAccountId === item.id ? 'bg-gray-100' : ''}`"
             @click="handleCustomerClick(item)"
        >
          <div class="flex flex-col w-full">
            <div class="flex items-center w-full justify-between">
              <div class="flex items-center">
                <el-tooltip
                    class="box-item"
                    effect="dark"
                    :content="item.employeeName"
                    placement="top"
                >
                  <div class="text-xs line-clamp-1 break-all">{{ item.employeeName }}</div>
                </el-tooltip>

                <div class=" ml-3">
                  <el-tag v-if="!item.enableStatus" type="danger" round effect="dark">禁用</el-tag>
                </div>
              </div>
              <div class="text-xs min-w-24 text-right text-gray-500">
                <span>会话：{{ item.sessionTotalQty }}</span>
              </div>
            </div>
            <div class="text-xs text-gray-500 mt-1 ml-1">
              <span>账号：{{ item.accountName }}</span>
            </div>
          </div>
        </div>
      </template>
      <template v-else>
        <el-empty description="暂无数据" :image-size="100"/>
        </template>
      </el-scrollbar>

      <el-scrollbar v-else :height="contactScrollHeight">
        <template v-if="lineAccountList.length > 0">
        <div v-for="item in lineAccountList"
             :key="item.id"
             :class="`border-t last:border-b py-2 px-3 w-full cursor-pointer ${chatRecordStore.lineAccountId === item.id ? 'bg-gray-100' : ''}`"
             @click="handleLineClick(item)"
        >
          <div class="w-full flex justify-center items-center gap-2">
            <div>
              <el-avatar :src="staticFileUrl+item.avatar" size="default" shape="circle">
                <img src="https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png" alt="头像" class="w-10 h-10 rounded-full"/>
              </el-avatar>
            </div>
            <div class="w-full flex flex-col items-start">
              <div class="flex w-full  text-sm">
                <div class="flex-1 line-clamp-1 break-all mb-1">
                  <el-tooltip
                      class="box-item"
                      effect="dark"
                      :content="item.remarkName || item.name"
                      placement="top"
                  >
                    <span>{{ item.remarkName || item.name }}</span>
                  </el-tooltip>
                </div>
                <el-tag size="small" effect="dark" type="success" v-if="item.oauthStatus === 1">授权有效</el-tag>
                <el-tag size="small" effect="dark" type="info" v-else>授权失效</el-tag>
              </div>
              <span class="text-[#999] text-xs">{{ item.fbPageId }}</span>
            </div>
          </div>
        </div>
      </template>
      <template v-else>
        <el-empty description="暂无数据" :image-size="100"/>
        </template>
      </el-scrollbar>
    </div>
  </div>
</template>

<style scoped lang="scss">

</style>
