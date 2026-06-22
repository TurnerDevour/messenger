<script setup lang="js">
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {addOrUpdateSubAccountApi, deleteGroupApi, deleteSubAccount, getAllGroupApi, getSubAccountPageApi} from "@/api/tenantAccount.js";
import {ArrowDown, Edit, MoreFilled, Plus} from "@element-plus/icons-vue";
import {ElMessage, ElMessageBox} from "element-plus";
import AddOrUpdateCustomerServiceDialog from "@/views/customerServiceManagement/dialog/AddOrUpdateCustomerServiceDialog.vue";
import EditSessionDayMaxDialog from "@/views/customerServiceManagement/dialog/EditSessionDayMaxDialog.vue";
import PermissionDialog from "@/views/customerServiceManagement/dialog/PermissionDialog.vue";
import BatchPermissionDialog from "@/views/customerServiceManagement/dialog/BatchPermissionDialog.vue";
import BatchSessionDayMaxDialog from "@/views/customerServiceManagement/dialog/BatchSessionDayMaxDialog.vue";
import UpdatePasswordVisible from "./dialog/UpdatePasswordVisible.vue";
import AddOrUpdateGroupDialog from "@/views/customerServiceManagement/dialog/AddOrUpdateGroupDialog.vue";
import SvgIcon from "@/components/SvgIcon/index.vue";
import BatchSetGroupDialog from "@/views/customerServiceManagement/dialog/BatchSetGroupDialog.vue";

const {tableHeight} = useTableHeight() // 表格高度
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 240,
})

// 获取客服列表
const multipleTableRef = ref()
const dataList = ref([])
const total = ref(0)
const loading = ref(false)
const queryForm = ref({
  groupId: null,
  employeeName: null,
  accountName: null,
  autoAllocationSession: null,
  enableStatus: null,
  page: {
    current: 1,
    size: 20
  }
})
const getSubAccountDataList = async () => {
  try {
    loading.value = true
    const res = await getSubAccountPageApi(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records.map(item => ({
        ...item,
        autoAllocationSession: item.enableStatus ? item.autoAllocationSession : false
      }))
      total.value = res.data.total
      loading.value = false
    }
  } catch (e) {
    loading.value = false
    console.log(e)
  }
}

// 新增客服
const rowInfo = ref(null)
const addCustomerServiceDialog = ref(false)
const handleAddCustomerService = () => {
  rowInfo.value = null
  addCustomerServiceDialog.value = true
}

// 编辑客服
const handleEditCustomerService = (row) => {
  rowInfo.value = row
  addCustomerServiceDialog.value = true
}

// 自动分配会话
const handleAutoAllocationSessionChange = async (row) => {
  const res = await addOrUpdateSubAccountApi({
    id: row.id,
    autoAllocationSession: row.autoAllocationSession
  })

  if (res.status === 0) {
    ElMessage.success('修改成功')
    await getSubAccountDataList()
  }
}

// 删除客服
const handleDeleteCustomerService = (row) => {
  ElMessageBox.confirm('此操作将永久删除该客服, 是否继续?', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    const res = await deleteSubAccount({accountId: row.id})
    if (res.status === 0) {
      ElMessage.success('删除成功')
      await getSubAccountDataList()
    }
  }).catch(() => {
    console.log('取消删除')
  })
}

// 修改密码
const rowData = ref(null)
const updatePwdVisible = ref(false)
const handleRestPwd = (row) => {
  rowData.value = row
  updatePwdVisible.value = true
}


// 编辑每日自动分配上限
const sessionDayMaxData = ref(null)
const editSessionDayMaxVisible = ref(false)
const handleEditSessionDayMax = (row) => {
  sessionDayMaxData.value = row
  editSessionDayMaxVisible.value = true
}

// 权限设置
const permissionRow = ref(null)
const permissionVisible = ref(false)
const handlePermission = (row) => {
  permissionRow.value = row
  permissionVisible.value = true
}

// 批量开启自动分配会话
const batchEnableAutoAllocation = async () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error("请至少选择一条数据");
    return;
  }

  const targets = multipleSelectionList.value.filter(
      (row) => row.enableStatus && row.autoAllocationSession !== true
  );

  if (targets.length === 0) {
    ElMessage.error("所选账号已经全部处于开启状态");
    return;
  }

  try {
    await ElMessageBox.confirm(
        `确认开启选中账号的自动分配会话？（共 ${targets.length} 个）`,
        "提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          confirmButtonClass: "messagebox-custom-confirm-btn",
          cancelButtonClass: "messagebox-page-custom-cancel-btn",
          type: "warning",
        }
    )

    loading.value = true;

    let successCount = 0;
    let failCount = 0;

    for (const row of targets) {
      try {
        const res = await addOrUpdateSubAccountApi({
          id: row.id,
          autoAllocationSession: true,
        });

        if (res.status === 0) {
          successCount += 1;
        } else {
          failCount += 1;
        }
      } catch (e) {
        failCount += 1;
      }
    }

    if (successCount > 0) ElMessage.success(`开启成功 ${successCount} 个`);
    if (failCount > 0) ElMessage.error(`开启失败 ${failCount} 个`);

    await getSubAccountDataList();
  } catch (e) {
    clearMultipleSelection();
  } finally {
    loading.value = false;
    clearMultipleSelection();
  }
}

// 批量关闭自动分配会话
const batchCloseAutoAllocation = async () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error("请至少选择一条数据");
    return;
  }

  const targets = multipleSelectionList.value.filter(
      (row) => row.enableStatus && row.autoAllocationSession === true
  );

  if (targets.length === 0) {
    ElMessage.error("所选账号已经处于全部关闭状态");
    return;
  }

  try {
    await ElMessageBox.confirm(
        `确认关闭选中账号的自动分配会话？（共 ${targets.length} 个）`,
        "提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          confirmButtonClass: "messagebox-custom-confirm-btn",
          cancelButtonClass: "messagebox-page-custom-cancel-btn",
          type: "warning",
        }
    )

    loading.value = true;

    let successCount = 0;
    let failCount = 0;

    for (const row of targets) {
      try {
        const res = await addOrUpdateSubAccountApi({
          id: row.id,
          autoAllocationSession: false,
        });

        if (res.status === 0) {
          successCount += 1;
        } else {
          failCount += 1;
        }
      } catch (e) {
        failCount += 1;
      }
    }

    if (successCount > 0) ElMessage.info(`关闭成功 ${successCount} 个`);
    if (failCount > 0) ElMessage.error(`关闭失败 ${failCount} 个`);

    await getSubAccountDataList();
  } catch (e) {
    clearMultipleSelection();
  } finally {
    loading.value = false;
    clearMultipleSelection();
  }
};

// 批量设置启用
const batchSetEnable = async () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error("请至少选择一条数据");
    return;
  }

  const targets = multipleSelectionList.value.filter((row) => !row.enableStatus);

  if (targets.length === 0) {
    ElMessage.warning("所选账号已全部处于正常状态");
    return;
  }

  try {
    await ElMessageBox.confirm(
        `确认启用选中账号？（共 ${targets.length} 个）`,
        "提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          confirmButtonClass: "messagebox-custom-confirm-btn",
          cancelButtonClass: "messagebox-page-custom-cancel-btn",
          type: "warning",
        }
    );

    loading.value = true;

    let successCount = 0;
    let failCount = 0;

    for (const row of targets) {
      try {
        const res = await addOrUpdateSubAccountApi({
          id: row.id,
          enableStatus: 1,
        });

        if (res?.status === 0) successCount += 1;
        else failCount += 1;
      } catch (e) {
        failCount += 1;
      }
    }

    if (successCount > 0) ElMessage.success(`启用成功 ${successCount} 个`);
    if (failCount > 0) ElMessage.error(`启用失败 ${failCount} 个`);

    await getSubAccountDataList();
  } catch (e) {
    // 取消/关闭弹窗
    clearMultipleSelection();
  } finally {
    loading.value = false;
    clearMultipleSelection();
  }
}

// 批量设置停用
const batchSetDisable = async () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error("请至少选择一条数据");
    return;
  }

  const targets = multipleSelectionList.value.filter((row) => !!row.enableStatus);

  if (targets.length === 0) {
    ElMessage.warning("所选账号已全部处于停用状态");
    return;
  }

  try {
    await ElMessageBox.confirm(
        `确认停用选中账号？（共 ${targets.length} 个）`,
        "提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          confirmButtonClass: "messagebox-custom-confirm-btn",
          cancelButtonClass: "messagebox-page-custom-cancel-btn",
          type: "warning",
        }
    );

    loading.value = true;

    let successCount = 0;
    let failCount = 0;

    for (const row of targets) {
      try {
        const res = await addOrUpdateSubAccountApi({
          id: row.id,
          enableStatus: 0,
        });

        if (res?.status === 0) successCount += 1;
        else failCount += 1;
      } catch (e) {
        failCount += 1;
      }
    }

    if (successCount > 0) ElMessage.success(`停用成功 ${successCount} 个`);
    if (failCount > 0) ElMessage.error(`停用失败 ${failCount} 个`);

    await getSubAccountDataList();
  } catch (e) {
    clearMultipleSelection();
  } finally {
    loading.value = false;
    clearMultipleSelection();
  }
}

// 批量设置权限
const batchSetPermissionVisible = ref(false)
const batchSetPermission = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error("请至少选择一条数据");
    return;
  }

  batchSetPermissionVisible.value = true
}
const updateBatchSetPermission = (val) => {
  batchSetPermissionVisible.value = val
  if (!val) {
    clearMultipleSelection();
  }
}

// 批量设置每日自动分配上限
const batchSessionDayMaxVisible = ref(false)
const batchSetSessionDayMax = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error("请至少选择一条数据");
    return;
  }
  batchSessionDayMaxVisible.value = true
}
const updateBatchSetSessionDayMax = (val) => {
  batchSessionDayMaxVisible.value = val
  if (!val) {
    clearMultipleSelection();
  }
}

// 批量设置客服分组
const batchSetGroupVisible = ref(false)
const handleBatchSetGroup = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error("请至少选择一条数据");
    return;
  }
  batchSetGroupVisible.value = true
}
const handleBatchSetGroupUpdateVisible = (val) => {
  batchSetGroupVisible.value = val;
  if (!val) {
    clearMultipleSelection();
  }
};

// 选中行
const multipleSelectionList = ref([])
const handleSelectionChange = (val) => {
  multipleSelectionList.value = val
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.page.current = val
  getSubAccountDataList()
}

// 刷新数据列表
const refreshDataList = () => {
  getSubAccountDataList()
  getGroupList()
  clearMultipleSelection()
}

const clearMultipleSelection = () => {
  multipleTableRef.value?.clearSelection();
  multipleSelectionList.value = [];
};

// 分组管理相关逻辑
const groupList = ref([])
const activeGroupId = ref(null)
const getGroupList = async () => {
  try {
    const res = await getAllGroupApi()
    if (res.status === 0) {
      groupList.value = res.data.group
      if (groupList.value.length > 0 && activeGroupId.value === null) {
        const allGroup = groupList.value.find(item => item.isDefault && item.groupName.includes('全部')) || groupList.value[0]
        activeGroupId.value = allGroup.id
        queryForm.value.groupId = allGroup.id
      }
      console.log(res)
    }
  } catch (e) {
    console.log(e)
  }
}

// 选择客服分组
const handleSelectGroup = (id) => {
  activeGroupId.value = id
  queryForm.value.groupId = id
  getSubAccountDataList()
}


// 记录下拉菜单显示状态，防止鼠标移入菜单子项时图标隐藏
const dropdownVisibleMap = ref({})
const handleDropdownVisibleChange = (id, val) => {
  dropdownVisibleMap.value[id] = val
}

const addOrUpdateGroupVisible = ref(false)
const groupRowInfo = ref(null)
const handleAddGroup = () => {
  groupRowInfo.value = null
  addOrUpdateGroupVisible.value = true
}

const handleEditGroup = (group) => {
  groupRowInfo.value = group
  addOrUpdateGroupVisible.value = true
}


// 删除客服分组
const handleDeleteGroup = (group) => {
  ElMessageBox.confirm('删除后客服会转移到【未分组】，是否继续操作？', '温馨提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await deleteGroupApi({id: group.id})
      if (res.status === 0) {
        ElMessage.success('删除成功')

        if (activeGroupId.value !== null) {
          queryForm.value.groupId = null
          activeGroupId.value = null
        }

        await getGroupList()
        await getSubAccountDataList()
      }
    } catch (e) {
      console.log(e)
    }
  })
}

onMounted(() => {
  getGroupList()
  getSubAccountDataList()
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div class="flex p-5 h-full">
      <div class="w-1/6 border-r border-gray-200 pr-4 flex flex-col h-[85vh]">
        <div class="flex justify-between items-center mb-4">
          <span class="text-base font-bold text-gray-700">分组管理</span>
          <el-button color="#5861FE" :icon="Plus" circle size="small" @click="handleAddGroup"/>
        </div>
        <el-scrollbar class="flex-1">
          <div class="flex-1 overflow-y-auto">
            <div
                v-for="group in groupList"
                :key="group.id"
                class="px-3 py-2 cursor-pointer rounded mb-1 transition-colors hover:bg-gray-100 flex items-center group"
                :class="activeGroupId === group.id ? 'bg-[#EEEFFF] font-medium' : 'text-gray-600'"
                @click="handleSelectGroup(group.id)"
            >
              <svg-icon icon-class="cs-group-fill" color="#AAAAAA" size="18"/>
              <el-tooltip
                  class="box-item flex-1"
                  effect="dark"
                  :content="group.groupName"
                  placement="top-start"
              >
                <div class="flex items-center flex-1 min-w-0 ml-1">
                  <span class="truncate">{{ group.groupName }}</span>
                  <span class="text-gray-400 shrink-0">（{{ group.accountCount }}）</span>
                </div>
              </el-tooltip>

              <el-dropdown
                  v-if="!group.isDefault"
                  trigger="hover"
                  class="ml-2 transition-opacity"
                  :class="[dropdownVisibleMap[group.id] ? 'opacity-100' : 'opacity-0 group-hover:opacity-100']"
                  @visible-change="(val) => handleDropdownVisibleChange(group.id, val)"
              >
                <el-icon class="cursor-pointer" size="16" color="#2c2c2c">
                  <MoreFilled/>
                </el-icon>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="handleEditGroup(group)">编辑</el-dropdown-item>
                    <el-dropdown-item @click="handleDeleteGroup(group)">删除</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>
        </el-scrollbar>
      </div>
      <div class="w-5/6 pl-4">
        <div ref="pageControlsRef">
          <el-form inline @keyup.enter="getSubAccountDataList">
          <el-form-item label="客服名称：">
            <el-input
                v-model="queryForm.employeeName"
                placeholder="请输入"
                clearable
                style="width: 150px;"
                @clear="getSubAccountDataList"
            />
          </el-form-item>
          <el-form-item label="账号：">
            <el-input
                v-model="queryForm.accountName"
                placeholder="请输入"
                clearable
                style="width: 150px;"
                @clear="getSubAccountDataList"
            />
          </el-form-item>
          <el-form-item label="自动分配：">
            <el-select
                v-model="queryForm.autoAllocationSession"
                placeholder="请选择"
                clearable
                style="width: 150px;"
                @change="getSubAccountDataList"
            >
              <el-option label="开启" :value="true"/>
              <el-option label="关闭" :value="false"/>
            </el-select>
          </el-form-item>
          <el-form-item label="状态：">
            <el-select
                v-model="queryForm.enableStatus"
                placeholder="请选择"
                clearable
                style="width: 150px;"
                @change="getSubAccountDataList"
            >
              <el-option label="正常" :value="1"/>
              <el-option label="停用" :value="0"/>
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button dark color="#5861FE" @click="getSubAccountDataList">查询</el-button>
            <el-button dark color="#5861FE" @click="handleAddCustomerService">新增客服</el-button>
            <el-dropdown class="ml-3">
              <el-button dark color="#5861FE">
                <div>批量操作</div>
                <el-icon class="el-icon--right">
                  <arrow-down/>
                </el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="batchEnableAutoAllocation">开启自动分配</el-dropdown-item>
                  <el-dropdown-item @click="batchCloseAutoAllocation">关闭自动分配</el-dropdown-item>
                  <el-dropdown-item divided @click="batchSetEnable">批量设置启用</el-dropdown-item>
                  <el-dropdown-item @click="batchSetDisable">批量设置停用</el-dropdown-item>
                  <el-dropdown-item divided @click="batchSetPermission">批量设置权限</el-dropdown-item>
                  <el-dropdown-item divided @click="batchSetSessionDayMax">每日自动分配上限</el-dropdown-item>
                  <el-dropdown-item divided @click="handleBatchSetGroup">编辑客服分组</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </el-form-item>
          </el-form>
        </div>

        <div ref="tableWrapperRef">
          <el-table
              ref="multipleTableRef"
              v-loading="loading"
              :data="dataList"
              :height="tableViewHeight"
              border
              style="width: 100%;"
              @selection-change="handleSelectionChange"
          >
          <el-table-column type="selection" header-align="center" align="center"/>
          <el-table-column type="index" label="序号" header-align="center" align="center" width="55"/>
          <el-table-column prop="employeeName" label="客服名称" header-align="center" align="center" show-overflow-tooltip/>
          <el-table-column prop="accountName" label="账号" header-align="center" align="center" show-overflow-tooltip/>
          <el-table-column prop="sessionTotalQty" label="当前会话数" header-align="center" align="center" show-overflow-tooltip/>
          <el-table-column label="每日自动分配上限" header-align="center" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <div class="flex items-center justify-center">
                <span class="truncate">{{ row.sessionDayMax }}</span>
                <el-icon v-if="row.roleId !== 1" :size="16" class="ml-1 cursor-pointer" @click="handleEditSessionDayMax(row)">
                  <Edit/>
                </el-icon>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="sessionDayQty" label="今日已分配会话" header-align="center" align="center" show-overflow-tooltip/>
          <el-table-column label="值班时间" header-align="center" align="center" show-overflow-tooltip>
            <template #default="{row}">
              <div class="flex items-center justify-center">
                <!--10:00:00 - 22:02:00 需要转换为10:00 - 22:02 ，后结束时间小于开始时间的时候，显示为22:00-次日08:00-->
                <span v-if="row.scheduledWorkTime && row.scheduledOffTime">
                {{ row.scheduledWorkTime.substring(0, 5) }} -
                <span v-if="row.scheduledOffTime < row.scheduledWorkTime">次日</span>
                {{ row.scheduledOffTime.substring(0, 5) }}
              </span>
                <span v-else>全天</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="autoAllocationSession" label="自动分配" header-align="center" align="center" width="100">
            <template #default="{row}">
              <el-switch
                  v-if="row.enableStatus"
                  v-model="row.autoAllocationSession"
                  inline-prompt
                  style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                  active-text="开启"
                  inactive-text="关闭"
                  :active-value="true"
                  :inactive-value="false"
                  @change="handleAutoAllocationSessionChange(row)"
              />
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" header-align="center" align="center" width="100">
            <template #default="{row}">
              <el-tag v-if="row.enableStatus" type="success">正常</el-tag>
              <el-tag v-else type="danger">停用</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" align="center" width="120">
            <template #default="{row}">
              <div class="flex items-center justify-center">
                <el-link style="color: #5861FE;" class="mr-4" underline="never" @click="handlePermission(row)">权限设置</el-link>
                <el-dropdown>
                  <el-icon color="#5861FE">
                    <MoreFilled/>
                  </el-icon>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item @click="handleEditCustomerService(row)">编辑</el-dropdown-item>
                      <el-dropdown-item :disabled="row.enableStatus" @click="handleDeleteCustomerService(row)">删除</el-dropdown-item>
                      <el-dropdown-item @click="handleRestPwd(row)">修改密码</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </template>
          </el-table-column>
          </el-table>
        </div>

        <div ref="tableFooterRef">
          <pagination
              class="flex justify-end mt-1.5"
              :total="total"
              :current-page="queryForm.page.current"
              :page-size="queryForm.page.size"
              @update:currentPage="handleUpdateCurrentPage"
          />
        </div>
      </div>
    </div>

    <AddOrUpdateCustomerServiceDialog
        :row-info="rowInfo"
        :group-list="groupList"
        :addOrUpdateCustomerServiceVisible="addCustomerServiceDialog"
        @update:addOrUpdateCustomerServiceVisible="addCustomerServiceDialog = $event"
        @refreshData="refreshDataList"
    />

    <PermissionDialog
        :row-data="permissionRow"
        :add-permission-visible="permissionVisible"
        @update:add-permission-visible="permissionVisible=$event"
    />

    <BatchPermissionDialog
        :selected-rows="multipleSelectionList"
        :batch-set-permission-visible="batchSetPermissionVisible"
        @update:batchSetPermissionVisible="updateBatchSetPermission"
        @refreshData="refreshDataList"
    />

    <EditSessionDayMaxDialog
        :session-day-max-data="sessionDayMaxData"
        :edit-session-day-max-visible="editSessionDayMaxVisible"
        @update:editSessionDayMaxVisible="editSessionDayMaxVisible=$event"
        @refreshData="refreshDataList"
    />

    <BatchSessionDayMaxDialog
        :batch-session-day-max-visible="batchSessionDayMaxVisible"
        :selected-rows="multipleSelectionList"
        @update:batchSessionDayMaxVisible="updateBatchSetSessionDayMax"
        @refreshData="refreshDataList"
    />

    <UpdatePasswordVisible
        :row-data="rowData"
        :show-update-pwd-visible="updatePwdVisible"
        @update:showUpdatePwdVisible="updatePwdVisible = $event"
    />

    <AddOrUpdateGroupDialog
        v-model="addOrUpdateGroupVisible"
        :row-data="groupRowInfo"
        @refreshData="getGroupList"
    />

    <BatchSetGroupDialog
        :modelValue="batchSetGroupVisible"
        @update:modelValue="handleBatchSetGroupUpdateVisible"
        :selected-rows="multipleSelectionList"
        :group-list="groupList"
        @refreshData="refreshDataList"
    />
  </div>
</template>