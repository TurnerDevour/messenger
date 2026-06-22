<script setup>
import {useRouter} from "vue-router";

const router = useRouter();
const props = defineProps({
  taskType: String,
  massTypeVisible: Boolean
})
const emit = defineEmits(['update:massTypeVisible'])

const channelType = ref('messenger')

const handleClose = () => {
  channelType.value = 'messenger'
  emit('update:massTypeVisible', false)
}

const handleSubmit = () => {
  const routeName = props.taskType === 'massSendPlan'
      ? 'massTaskCreate'
      : 'circularPlanTaskCreate'

  router.push({
    name: routeName,
    query: {
      channelType: channelType.value
    }
  })

  handleClose()
}
</script>

<template>
  <CustomDialog
      :model-value="massTypeVisible"
      :show-footer="false"
      title="新增群发"
      width="20%"
      @close="handleClose"
      @confirm="handleSubmit"
      destroy-on-close
  >

    <div class="p-4">
      <div class="text-xs text-[#999999]">选择你需要群发消息的社媒平台：</div>

      <div class="flex flex-col mt-4">
        <div class="flex flex-col items-center border">
          <div class="flex items-center border-b w-full pl-4">
            <el-radio v-model="channelType" value="messenger">
              <div class="flex items-center ml-2">
                <img class="w-4 h-4 rounded" src="@/assets/images/messenger2.png" alt=""/>
                <div class="text-xs ml-2">Facebook</div>
              </div>
            </el-radio>
          </div>
          <div class="flex items-center w-full pl-4">
            <el-radio v-model="channelType" value="instagram">
              <div class="flex items-center ml-2">
                <img class="w-4 h-4 rounded" src="@/assets/images/instagram2.png" alt=""/>
                <div class="text-xs ml-2">Instagram</div>
              </div>
            </el-radio>
          </div>
        </div>
      </div>

      <div class="flex justify-center mt-6">
        <el-button color="#5861FE" class="ml-2" @click="handleSubmit">下一步</el-button>
        <el-button plain color="#5861FE" @click="handleClose">取消</el-button>
      </div>
    </div>

  </CustomDialog>
</template>

<style scoped lang="scss">
:deep(.el-radio) {
  margin-right: 0;
}
</style>
