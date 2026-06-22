<script setup>
import CustomerListTab from "@/views/marketing/massSendAndCircularPlan/circularPlan/drawer/CustomerListTab.vue";
import DynamicConditionTab from "@/views/marketing/massSendAndCircularPlan/circularPlan/drawer/DynamicConditionTab.vue";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";

const translateStore = useTranslateStore()

const props = defineProps({
  selectCustomerVisible: {
    type: Boolean,
    default: false
  },
  selectedCustomerList: {
    type: Array,
    default: () => []
  },
  recipientIds: {
    type: Array,
    default: () => []
  },
  recipientType: {
    type: Number,
    default: 1
  },
  dynamicCondition: {
    type: Object,
    default: () => ({
      channelIds: [],
      owner: [],
      tagIds: [],
      notTagIds: [],
      lastChatTime: null,
      lastChatTimeEnd: null,
      createTime: null,
      createTimeEnd: null,
    })
  },
  fanQueryCondition: {
    type: Object,
    default: null
  },
  fanQueryLimit: {
    type: Number,
    default: 0
  }
})
const emit = defineEmits(['update:selectCustomerVisible', 'emitBatchCustomerList', 'dynamicCondition'])

const DEFAULT_TAB = 'customer'
const createLoadedTabs = (tabName = null) => ({
  customer: tabName === 'customer',
  dynamicCondition: tabName === 'dynamicCondition'
})

const normalizeTabName = (tabName) => {
  return tabName === 'dynamicCondition' ? 'dynamicCondition' : DEFAULT_TAB
}

const markTabAsLoaded = (tabName) => {
  loadedTabs.value[normalizeTabName(tabName)] = true
}

const requestDynamicConditionOnce = (tabName) => {
  if (normalizeTabName(tabName) !== 'dynamicCondition' || hasRequestedDynamicCondition.value) {
    return
  }

  nextTick(() => {
    dynamicConditionRef.value?.getDataList?.()
    hasRequestedDynamicCondition.value = true
  })
}

watch(() => props.selectCustomerVisible, (newValue) => {
  if (newValue) {
    const initialTab = props.recipientType === 2 ? 'dynamicCondition' : DEFAULT_TAB
    activeName.value = initialTab
    loadedTabs.value = createLoadedTabs(initialTab)
    hasRequestedDynamicCondition.value = false
    requestDynamicConditionOnce(initialTab)
  }
}, {immediate: true})

const customerRef = ref()
const dynamicConditionRef = ref()
const activeName = ref(DEFAULT_TAB)
const loadedTabs = ref(createLoadedTabs())
const hasRequestedDynamicCondition = ref(false)
const handleTabChange = (val) => {
  activeName.value = normalizeTabName(val)
  markTabAsLoaded(activeName.value)
  requestDynamicConditionOnce(activeName.value)
}

const langList = computed(() => translateStore.langList)

const handleConfirm = () => {
  handleClose()
}

const handleBatchCustomerList = (payload) => {
  emit('emitBatchCustomerList', payload)
}

const handleDynamicCondition = (form) => {
  emit("dynamicCondition", form)
}

const handleClose = () => {
  activeName.value = DEFAULT_TAB
  emit('update:selectCustomerVisible', false)
}

onMounted(async () => {
  await translateStore.initSupportedLanguages()
})
</script>

<template>
  <CustomDrawer
      size="80%"
      :model-value="selectCustomerVisible"
      :with-header="false"
      :show-footer="false"
      :show-close-icon="false"
      :destroy-on-close="true"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <div class="px-3">
      <el-tabs v-model="activeName" @tab-change="handleTabChange">
        <el-tab-pane label="按选中用户群发" name="customer">
          <CustomerListTab
              ref="customerRef"
              v-if="loadedTabs.customer"
              v-show="activeName === 'customer'"
              :langList="langList"
              :selected-customer-list="props.selectedCustomerList"
              :recipient-ids="props.recipientIds"
              :recipient-type="props.recipientType"
              :fan-query-condition="props.fanQueryCondition"
              :fan-query-limit="props.fanQueryLimit"
              @close="handleClose"
              @confirm="handleBatchCustomerList"
          />
        </el-tab-pane>
        <el-tab-pane label="按条件动态群发" name="dynamicCondition">
          <DynamicConditionTab
              ref="dynamicConditionRef"
              v-if="loadedTabs.dynamicCondition"
              v-show="activeName === 'dynamicCondition'"
              :dynamic-condition="props.dynamicCondition"
              @close="handleClose"
              @confirm="handleDynamicCondition"
          />
        </el-tab-pane>
      </el-tabs>
    </div>
  </CustomDrawer>
</template>
