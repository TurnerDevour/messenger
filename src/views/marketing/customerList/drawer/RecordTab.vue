<script setup>
import {Comment, Promotion} from "@element-plus/icons-vue";
import {useCustomerStore} from "@/store/modules/useCustomerStore.js";
import ChatAreaDrawer from "@/views/marketing/customerList/components/chat/ChatAreaDrawer.vue";
import CommentAreaDrawer from "@/views/marketing/customerList/components/comment/CommentAreaDrawer.vue";

const customerStore = useCustomerStore();

const props = defineProps({
  drawer: Boolean,
});

const emit = defineEmits(['update:drawer']);

watch(() => props.drawer, (newVal) => {
  customerStore.setDrawerData(newVal);

  if (!newVal) {
    // 关闭抽屉时，重置tab和粉丝类型
    customerStore.setTabActive("chat");
    customerStore.setFansType(1);
  }
});

const handleTabActiveClick = (tab) => {
  if (customerStore.tabActive === tab.name) return;
  customerStore.setTabActive(tab.name);

  customerStore.setFansType(tab.name === "comment" ? 3 : 1);
}

const handleClose = () => {
  emit('update:drawer', false);
};


</script>

<template>
  <CustomDrawer
      :model-value="drawer"
      :with-header="false"
      :show-footer="false"
      size="70%"
      @close="handleClose"
      :destroy-on-close="true"
  >
    <div class="w-full h-full ">
      <el-tabs
          v-model="customerStore.tabActive"
          tab-position="left"
          stretch
          @tab-click="handleTabActiveClick"
      >
        <el-tab-pane name="chat" lazy>
          <template #label>
            <div class="custom-tabs-label">
              <el-icon size="20">
                <Promotion/>
              </el-icon>
            </div>
          </template>

          <ChatAreaDrawer @cancel="handleClose"/>
        </el-tab-pane>

        <el-tab-pane name="comment" lazy>
          <template #label>
            <div class="custom-tabs-label">
              <el-icon size="20">
                <Comment/>
              </el-icon>
            </div>
          </template>

          <CommentAreaDrawer @cancel="handleClose"/>
        </el-tab-pane>
      </el-tabs>
    </div>
  </CustomDrawer>
</template>

<style scoped lang="scss">
:deep(.el-tabs--left .el-tabs__header.is-left) {
  margin-right: 0;
}

:deep(.el-tabs--left) {
  height: 100%;
}
</style>
