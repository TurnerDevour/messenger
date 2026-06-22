<script setup>
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useCustomerDisplayName} from "@/views/home/hooks/useCustomerDisplayName.js";
import TextTab from "@/views/home/components/history/TextTab.vue";
import ImageVideoTab from "@/views/home/components/history/ImageVideoTab.vue";
import AttachmentTab from "@/views/home/components/history/AttachmentTab.vue";

const sessionStore = useSessionStore()
const props = defineProps({
  drawer: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['update:drawer'])

const recordTabActive = ref('text')
const handleRecordTabActiveClick = (tab) => {
  if (recordTabActive.value === tab.paneName) {
    return
  }

  recordTabActive.value = tab.paneName;
}

watch(() => props.drawer, (visible) => {
  if (!visible) {
    recordTabActive.value = 'text'
  }
})

const handleClose = () => {
  emit('update:drawer', false);
}

const displayCustomerName = useCustomerDisplayName(computed(() => sessionStore.detailInfo), '客户')

const drawerTitle = computed(() => `与 “${displayCustomerName.value}” 的聊天记录`)
</script>

<template>
  <CustomDrawer
      :model-value="drawer"
      :with-header="true"
      :show-footer="false"
      :title="drawerTitle"
      size="40%"
      @close="handleClose"
  >
    <el-tabs v-model="recordTabActive" stretch @tab-click="handleRecordTabActiveClick">
      <el-tab-pane label="消息" name="text" lazy>
        <TextTab
            ref="textTabRef"
            :drawer="drawer"
            :active="recordTabActive === 'text'"
        />
      </el-tab-pane>
      <el-tab-pane label="图片/视频" name="imageVideoTab" lazy>
        <ImageVideoTab
            ref="imageVideoRef"
            :drawer="drawer"
            :active="recordTabActive === 'imageVideoTab'"
        />
      </el-tab-pane>
      <el-tab-pane label="附件" name="attachment" lazy>
        <AttachmentTab
            ref="attachmentRef"
            :drawer="drawer"
            :active="recordTabActive === 'attachment'"
        />
      </el-tab-pane>
    </el-tabs>
  </CustomDrawer>
</template>