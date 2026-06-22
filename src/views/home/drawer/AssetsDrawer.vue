<script setup>
import AssetsCard from "@/views/home/drawer/AssetsCard.vue";

const props = defineProps({
  drawer: Boolean
});
const emit = defineEmits(['update:drawer']);

const segmentedValue = ref('')
const handleSegmentedValue = (val) => {
  segmentedValue.value = val
}

const handleEmitTabActive = () => {
  activeTab.value = 'personAssets';
}

// tab切换个人素材库和公共素材库
const publicRef = ref()
const personRef = ref()
const activeTab = ref('personAssets');
const handleTabClick = (tab) => {
  activeTab.value = tab.name;
  activeTab.value === 'publicAssets' ? segmentedValue.value = 'picture' : segmentedValue.value = 'picture';
};


const handleClose = () => {
  emit('update:drawer', false);
}
</script>

<template>
  <CustomDrawer
      :model-value="drawer"
      :with-header="false"
      :show-footer="false"
      title="创建任务"
      size="40%"
      @close="handleClose"
  >
    <el-tabs v-model="activeTab" stretch @tab-click="handleTabClick">
      <el-tab-pane label="个人素材库" name="personAssets">
        <div class="px-4">
          <assets-card
              v-if="activeTab === 'personAssets'"
              ref="personRef"
              :drawer="drawer"
              tab-active="personAssets"
              @onEmitTabActive="handleEmitTabActive"
              @onEmitSegmentedValue="handleSegmentedValue"
              @onEmitClose="handleClose"
          />
        </div>
      </el-tab-pane>

      <el-tab-pane label="公共素材库" name="publicAssets">
        <div class="px-4">
          <assets-card
              v-if="activeTab === 'publicAssets'"
              ref="publicRef"
              :drawer="drawer"
              tab-active="publicAssets"
              @onEmitTabActive="handleEmitTabActive"
              @onEmitSegmentedValue="handleSegmentedValue"
              @onEmitClose="handleClose"
          />
        </div>
      </el-tab-pane>
    </el-tabs>
  </CustomDrawer>
</template>