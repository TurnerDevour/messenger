<script setup>
import dayjs from "dayjs";
import Record from "@/views/chatHistory/components/Record.vue";

const props = defineProps({
  drawer: {
    type: Boolean,
    required: true,
  },
  rowData: {
    type: Object,
    default: null
  },
})
const emit = defineEmits(['update:drawer'])


const sendTime = ref(null)
const sendTimeEnd = ref(null)
watch(() => props.drawer, (newVal) => {
  if (newVal) {
    if (props.rowData.sendTime) {
      sendTime.value = dayjs(props.rowData.sendTime).subtract(1, 'hour').format('YYYY-MM-DD HH:mm:ss');
      sendTimeEnd.value = props.rowData.sendTime
    }
  }
})

const handleClose = () => {
  emit('update:drawer', false)
}
</script>

<template>
  <CustomDrawer
      :model-value="drawer"
      :with-header="true"
      :show-close-icon="false"
      :show-footer="false"
      :title="`${rowData?.customerNickname} 的聊天记录`"
      size="65%"
      @close="handleClose"
      :destroy-on-close="true"
  >
    <Record
        :row-data="rowData"
        :send-time="sendTime"
        :send-time-end="sendTimeEnd"
    />
  </CustomDrawer>
</template>

<style scoped lang="scss">

</style>