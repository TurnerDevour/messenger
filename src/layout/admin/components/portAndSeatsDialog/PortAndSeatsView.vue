<script setup>
import PortViewTab from "@/layout/admin/components/portAndSeatsDialog/PortViewTab.vue";
import SeatsViewTab from "@/layout/admin/components/portAndSeatsDialog/SeatsViewTab.vue";

const props = defineProps({
  portAndSeatsVisible: Boolean
})
const emit = defineEmits(['update:portAndSeatsVisible'])

watch(() => props.portAndSeatsVisible, (newVal) => {
  if (newVal) {
    nextTick(() => {
      protViewRef.value.getDataList()
    })
  }
})

const activeName = ref('port')
const protViewRef = ref()
const seatViewRef = ref()
const handleClick = (tab) => {
  activeName.value = tab.paneName

  if (tab.paneName === 'port') {
    protViewRef.value.getDataList()
  } else if (tab.paneName === 'seats') {
    seatViewRef.value.getDataList()
  }
}

const handleClose = () => {
  activeName.value = 'port'
  emit('update:portAndSeatsVisible', false)
}
</script>

<template>
  <CustomDialog
      :model-value="portAndSeatsVisible"
      :show-footer="false"
      :show-header="false"
      width="60%"
      @close="handleClose"
  >
    <div class="p-4">
      <el-tabs v-model="activeName" @tab-click="handleClick">
        <el-tab-pane label="端口套餐" name="port">
          <PortViewTab ref="protViewRef"/>
        </el-tab-pane>
        <el-tab-pane label="坐席套餐" name="seats">
          <SeatsViewTab ref="seatViewRef"/>
        </el-tab-pane>
      </el-tabs>
    </div>
  </CustomDialog>
</template>
