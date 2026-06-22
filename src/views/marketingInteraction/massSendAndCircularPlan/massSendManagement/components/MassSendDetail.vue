<script setup>
import {useRoute} from "vue-router";
import {getMassSendTaskDetail, getMassSendTaskStatistics} from "@/api/massSendTask.js";
import StaticDataList from "@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/components/StaticDataList.vue";
import ViewMassContentDialog from "@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/dialog/ViewMassContentDialog.vue";
import {WarningFilled} from "@element-plus/icons-vue";

const route = useRoute();


// 获取任务详情
const taskInfo = ref(null)
const getTaskDetail = async () => {
  try {
    const res = await getMassSendTaskDetail({taskId: Number(route.query.taskId)});
    if (res.status === 0) {
      taskInfo.value = {
        ...res.data,
        status: Number(route.query.status),
      }
    }
  } catch (e) {
    console.log(e)
  }
}

// 获取统计数据
const staticData = ref(null)
const replyRateText = computed(() => {
  const replyCount = Number(staticData.value?.replyCount)
  const successCount = Number(staticData.value?.successCount)

  if (!Number.isFinite(replyCount) || !Number.isFinite(successCount) || successCount <= 0) {
    return '0.00%'
  }

  return `${((replyCount / successCount) * 100).toFixed(2)}%`
})

const getStatisticsData = async () => {
  try {
    const res = await getMassSendTaskStatistics({taskId: Number(route.query.taskId)})
    if (res.status === 0) {
      staticData.value = res.data
    }
  } catch (e) {
    console.log(e)
  }
}

// 查看群发内容
const viewMassContentVisible = ref(false);
const viewMassContent = () => {
  viewMassContentVisible.value = true
}

const tabActive = ref("all");
const handleTabClick = (tab) => {
  tabActive.value = tab.paneName
};

onMounted(() => {
  getTaskDetail()
  getStatisticsData()
})
</script>

<template>
  <div class="p-4">
    <div class="">
      <el-descriptions v-if="taskInfo" :column="3" border>
        <el-descriptions-item label="任务名称" label-align="center">
          <span class="mr-2">{{ taskInfo.taskName }}</span>
          <el-tag v-if="taskInfo.status === 0" type="info">待发送</el-tag>
          <el-tag v-else-if="taskInfo.status === 1" type="warning">发送中</el-tag>
          <el-tag v-else-if="taskInfo.status === 2" type="success">已完成</el-tag>
          <el-tag v-else-if="taskInfo.status === 3" type="danger">已取消</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="社媒平台" label-align="center">
          <span v-if="taskInfo.channelType === 'messenger'">Facebook</span>
          <span v-else>Instagram</span>
        </el-descriptions-item>
        <el-descriptions-item label="群发客户" label-align="center">{{ taskInfo.recipientIds.length }}人</el-descriptions-item>
        <el-descriptions-item label="群发内容" label-align="center">
          <span class="cursor-pointer text-[#5861FE]" @click="viewMassContent">查看</span>
        </el-descriptions-item>
        <el-descriptions-item label="发送规则" label-align="center">
          <span v-if="taskInfo.scheduledTime">定时发送（{{ taskInfo.scheduledTime }}）</span>
          <span v-else>立即发送</span>
        </el-descriptions-item>
        <el-descriptions-item label="发送间隔" label-align="center">
          <span v-if="taskInfo.intervalMin && taskInfo.intervalMax">自定义频率（隔{{ taskInfo.intervalMin }} - {{ taskInfo.intervalMax }}秒）</span>
        </el-descriptions-item>
      </el-descriptions>
    </div>

    <div class="border p-4 mt-4">
      <el-tabs stretch v-model="tabActive" @tab-click="handleTabClick">
        <el-tab-pane name="all" style="height: 100%">
          <template #label>
            <div class="flex flex-col items-center justify-center">
              <span>计划发送人数</span>
              <span class="text-xl mb-2">{{ route.query?.userTotal || 0 }}</span>
            </div>
          </template>
          <StaticDataList
              v-if="tabActive === 'all'"
              :tab-active="tabActive"
              :taskId="Number(route.query.taskId)"
          />
        </el-tab-pane>
        <el-tab-pane name="success" style="height: 100%">
          <template #label>
            <div class="flex flex-col items-center justify-center">
              <span>发送成功人数</span>
              <div>
                <span class="text-xl mb-2">{{ staticData?.successCount }}</span>
                <span class="text-xs mb-2">（{{ ((staticData?.successCount / route.query?.userTotal) * 100).toFixed(2) || 0.00 }}%）</span>
              </div>
            </div>
          </template>
          <StaticDataList
              v-if="tabActive === 'success'"
              :filter-status="[1]"
              :tab-active="tabActive"
              :taskId="Number(route.query.taskId)"
          />
        </el-tab-pane>
        <el-tab-pane name="fail" style="height: 100%">
          <template #label>
            <div class="flex flex-col items-center justify-center">
              <span>发送失败人数</span>
              <span class="text-xl mb-2">{{ staticData?.failCount }}</span>
            </div>
          </template>
          <StaticDataList
              v-if="tabActive === 'fail'"
              :filter-status="[2]"
              :tab-active="tabActive"
              :taskId="Number(route.query.taskId)"
          />
        </el-tab-pane>
        <el-tab-pane name="reply" style="height: 100%">
          <template #label>
            <div class="flex flex-col items-center justify-center">
              <div class="flex items-center">
                <span>回复人数</span>
                <el-tooltip
                    class="box-item"
                    effect="dark"
                    content="用户接收消息后，7天内有发送消息将标记为已回复"
                    placement="top"
                >
                  <el-icon color="#999999" class="ml-1 cursor-pointer">
                    <WarningFilled/>
                  </el-icon>
                </el-tooltip>
              </div>
              <div>
                <span class="text-xl mb-2">{{ staticData?.replyCount }}</span>
                <span class="text-xs mb-2">（{{ replyRateText }}）</span>
              </div>
            </div>
          </template>
          <StaticDataList
              v-if="tabActive === 'reply'"
              :replied="1"
              :tab-active="tabActive"
              :taskId="Number(route.query.taskId)"
          />
        </el-tab-pane>
      </el-tabs>
    </div>

    <ViewMassContentDialog
        :view-mass-content-visible="viewMassContentVisible"
        :detail-info="taskInfo"
        @update:view-mass-content-visible="viewMassContentVisible=$event"
    />
  </div>
</template>

<style scoped lang="scss">
:deep(.el-tabs__item) {
  height: 55px;
}
</style>
