<script setup>
import {useCustomerStore} from "@/store/modules/useCustomerStore.js";
import CustomerInfoPanel from "@/components/CustomerInfoPanel/index.vue";

const customerStore = useCustomerStore();

const cronyInfo = computed(() => customerStore.cronyInfo)
const tagList = computed(() => customerStore.customerData?.tags)

const defaultSessionInfo = Object.freeze({
  settop: 0,
  setcollect: 0,
  setquiet: 0,
  setinvalid: 0
})
const sessionInfo = computed(() => cronyInfo.value?.sessionInfo ?? defaultSessionInfo)
</script>

<template>
  <CustomerInfoPanel
      :crony-info="cronyInfo"
      :tag-list="tagList"
      :session-info="sessionInfo"
  />
</template>

