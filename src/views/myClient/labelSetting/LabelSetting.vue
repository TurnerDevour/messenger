<script setup lang="js">
import PublicLabelTab from "@/views/myClient/labelSetting/components/PublicLabelTab.vue";
import PersonalLabelTab from "@/views/myClient/labelSetting/components/PersonalLabelTab.vue";

const publicLabelRef = ref()
const personalLabelRef = ref()
const tabActive = ref('publicLabel')
const handleMassClick = (tab) => {
  tabActive.value = tab.paneName
  if (tab.paneName === 'publicLabel') {
    publicLabelRef.value.getPublicLabelList()
  } else if (tab.paneName === 'personalLabel') {
    personalLabelRef.value.getPersonalLabelList()
  }
};

</script>

<template>
  <div class="p-4">
    <el-tabs v-model="tabActive" class="demo-tabs" @tab-click="handleMassClick">
      <el-tab-pane label="公共标签" name="publicLabel" style="height: 100%">
        <PublicLabelTab ref="publicLabelRef"/>
      </el-tab-pane>
      <el-tab-pane label="客服个人标签" name="personalLabel" style="height: 100%">
        <PersonalLabelTab ref="personalLabelRef"/>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>