<script setup>
import {useRoute, useRouter} from "vue-router";
import MassSendList from '@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/MassSendList.vue'
import CircularPlan from "@/views/marketingInteraction/massSendAndCircularPlan/circularPlan/CircularPlan.vue";

const route = useRoute()
const router = useRouter()
const DEFAULT_TAB = 'massSendPlan'
const activeName = ref(DEFAULT_TAB)
const loadedTabs = ref({
  massSendPlan: false,
  circularPlan: false,
})

const normalizeTabName = (tabName) => {
  return tabName === 'circularPlan' ? 'circularPlan' : DEFAULT_TAB
}

const markTabAsLoaded = (tabName) => {
  loadedTabs.value[normalizeTabName(tabName)] = true
}

const handleTabChange = (val) => {
  const currentTab = normalizeTabName(val)

  if (route.query.tab === currentTab || (!route.query.tab && currentTab === DEFAULT_TAB)) {
    activeName.value = currentTab
    return
  }

  router.replace({
    name: 'massSending',
    query: currentTab === 'circularPlan' ? {tab: 'circularPlan'} : {}
  })
}

watch(() => route.query.tab, (tab) => {
  activeName.value = normalizeTabName(tab)
  markTabAsLoaded(tab)
}, {immediate: true})


</script>

<template>
  <div class="px-3">
    <el-tabs v-model="activeName" @tab-change="handleTabChange">
      <el-tab-pane label="群发任务" name="massSendPlan">
        <div v-if="loadedTabs.massSendPlan" v-show="activeName === 'massSendPlan'">
          <MassSendList/>
        </div>
      </el-tab-pane>
      <el-tab-pane label="循环计划" name="circularPlan">
        <div v-if="loadedTabs.circularPlan" v-show="activeName === 'circularPlan'">
          <CircularPlan/>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>