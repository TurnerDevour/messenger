<script setup lang="js">
import PrivateMessageTab from "@/views/myClient/customerList/components/chat/PrivateMessageTab.vue";
import CommentCustomerTab from "@/views/myClient/customerList/components/comment/CommentCustomerTab.vue";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";

const translateStore = useTranslateStore()
const tabActive = ref('privateMessage')

const langList = computed(() => translateStore.langList)


onMounted(async () => {
  await translateStore.initSupportedLanguages()
})
</script>

<template>
  <div class="px-4">
    <el-tabs v-model="tabActive" class="demo-tabs">
      <el-tab-pane label="私信" name="privateMessage" style="height: 100%" lazy>
        <PrivateMessageTab :langList="langList"/>
      </el-tab-pane>
      <el-tab-pane label="评论" name="commentCustomer" style="height: 100%" lazy>
        <CommentCustomerTab :langList="langList"/>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>