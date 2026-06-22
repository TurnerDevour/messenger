<script setup>
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {ElMessage, ElMessageBox} from "element-plus";
import AddOrEditGroupDialog from "@/views/home/dialog/AddOrEditGroupDialog.vue";
import {deleteCronyGroup, updateIsDisplayCronyGroup, updateSortCronyGroup} from "@/api/cronyGroup.js";

const sessionStore = useSessionStore()

const props = defineProps({
  groupVisible: Boolean
})
const emit = defineEmits(['update:groupVisible'])

// 自定义分组
const customGroupList = computed(() =>
    sessionStore.allGroupList.group?.filter(item => item.isDefault === false) ?? []
)

// 系统分组
const systemGroupList = computed(() =>
    sessionStore.allGroupList.group?.filter(item => item.isDefault === true) ?? []
)


watch(() => props.groupVisible, (newVal) => {
  if (newVal) {
    sessionStore.getAllGroupList()
  }
})

// 刷新数据
const refreshData = () => {
  sessionStore.getAllGroupList()
}

// 新增分组
const group = ref(null) // 分组信息
const addOrEditGroupVisible = ref(false) // 新增/编辑分组弹窗
const handleAdd = () => {
  group.value = null
  addOrEditGroupVisible.value = true
}
// 编辑分组
const handleEdit = (item) => {
  group.value = item
  addOrEditGroupVisible.value = true
}

// 向上操作
const handleUp = async (item) => {
  // 判断当前的这个元素是否是第一个元素
  const index = customGroupList.value.findIndex(i => i.id === item.id)
  if (index === 0) {
    ElMessage.error('已经是第一个了')
    return
  }

  // 拿到当前元素的前一个元素
  const targetItem = customGroupList.value[index - 1]

  const res = await updateSortCronyGroup({
    id: item.id,
    targetId: targetItem.id
  })

  if (res.status === 0) {
    refreshData()
  }
}
// 向下操作
const handleDown = async (item) => {
  // 判断当前的这个元素是否是最后一个元素
  const index = customGroupList.value.findIndex(i => i.id === item.id)
  if (index === customGroupList.value.length - 1) {
    ElMessage.error('已经是最后一位了')
    return
  }
  // 拿到当前元素的下一个元素
  const targetItem = customGroupList.value[index + 1]

  const res = await updateSortCronyGroup({
    id: item.id,
    targetId: targetItem.id
  })

  if (res.status === 0) {
    refreshData()
  }
}
// 删除操作
const handleDelete = (item) => {
  ElMessageBox.confirm(`确定要删除该分组吗？`, '提示', {
    title: '温馨提示',
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  }).then(async () => {
    const res = await deleteCronyGroup({
      id: item.id
    })
    if (res.status === 0) {
      ElMessage.success('删除成功')
      refreshData()
    }
  }).catch(() => {
  })
}
// 显示/隐藏操作
const handleDisplayChange = async (item) => {
  const res = await updateIsDisplayCronyGroup({
    id: item.id,
    isDisplay: item.isDisplay
  })

  if (res.status === 0) {
    ElMessage.success('修改成功')
  }
}
// 关闭弹窗
const handleClose = () => {
  emit('update:groupVisible', false)
}
</script>

<template>
  <CustomDialog
      :model-value="groupVisible"
      :show-footer="false"
      title="管理分组"
      show-close-btn-color
      width="30%"
      @close="handleClose"
  >
    <div class="px-5">
      <!--自定义分组-->
      <div class="">
        <div class="flex items-center justify-between my-1">
          <div class="text-sm text-gray-400">自定义分组：</div>
          <el-button plain @click="handleAdd">新增</el-button>
        </div>

        <div class="h-[500px] border border-gray-200">
          <el-scrollbar :height="500">
            <div class="w-full flex flex-col mb-3">
              <template v-if="customGroupList.length > 0">
                <div v-for="item in customGroupList"
                     :key="item.id"
                     class="w-full h-10  flex items-center text-sm cursor-pointer border-b border-gray-100 hover:bg-gray-50"
                >
                  <div class="flex items-center flex-1 pl-2">
                    <div class="line-clamp-1">{{ item.groupName }}</div>
                    <div>（{{ item.fansCount }}）</div>
                  </div>

                  <!--操作功能-->
                  <div class="flex items-center pr-2">
                    <svg-icon icon-class="group_up" size="18" color="#5861FE" @click="handleUp(item)" style="margin: 4px;"/>

                    <svg-icon icon-class="group_up" size="18" color="#5861FE" style="transform: rotate(180deg); margin: 4px;" @click="handleDown(item)"/>

                    <svg-icon icon-class="group_edit" size="16" color="#5861FE" style="margin: 4px 6px" @click="handleEdit(item)"/>

                    <svg-icon icon-class="group_delete" size="16" color="#5861FE" style="margin: 4px;" @click="handleDelete(item)"/>
                  </div>
                </div>
              </template>
              <template v-else>
                <el-empty :image-size="50" description="暂无数据"/>
              </template>
            </div>
          </el-scrollbar>
        </div>
      </div>

      <!--系统分组-->
      <!--<div class="pb-5">
        <div class="flex items-center justify-between my-2">
          <div class="text-sm text-gray-400">系统分组：</div>
        </div>

        <div class="h-[180px] border border-gray-200">
          <el-scrollbar :height="180">
            <div class="w-full flex flex-col mb-3">
              <template v-if="systemGroupList.length > 0">
                <div v-for="item in systemGroupList"
                     :key="item.id"
                     class="w-full h-10 flex items-center text-sm cursor-pointer border-b border-gray-100 hover:bg-gray-50"
                >
                  <div class="flex items-center flex-1 pl-2">
                    <div class="line-clamp-1">{{ item.groupName }}</div>
                    <div>（{{ item.fansCount }}）</div>
                  </div>

                  &lt;!&ndash;操作功能&ndash;&gt;
                  <div class="flex items-center ml-2 pr-2">
                    <el-switch
                        v-model="item.isDisplay"
                        inline-prompt
                        active-text="展示"
                        inactive-text="隐藏"
                        style="&#45;&#45;el-switch-on-color: #5861FE; &#45;&#45;el-switch-off-color: #DCDFE6"
                        @click="handleDisplayChange(item)"
                    />
                  </div>
                </div>
              </template>
              <template v-else>
                <el-empty :image-size="50" description="暂无数据"/>
              </template>
            </div>
          </el-scrollbar>
        </div>
      </div>-->
    </div>
  </CustomDialog>

  <AddOrEditGroupDialog
      :add-or-edit-group-visible="addOrEditGroupVisible"
      :group="group"
      @update:addOrEditGroupVisible="addOrEditGroupVisible=$event"
      @refresh-data="refreshData"
  />
</template>

<style scoped lang="scss">
:deep(.el-empty__description) {
  margin-top: 10px;
}
</style>