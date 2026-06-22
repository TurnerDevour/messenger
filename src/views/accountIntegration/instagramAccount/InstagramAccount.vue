<script setup lang="js">
import {batchDeleteInstagramUsers, getInstagramUserPage, instagramUserMessengerSwitch, syncInstagramUserFans} from "@/api/instagramUser.js";
import {ArrowDown, Edit, InfoFilled, MoreFilled} from "@element-plus/icons-vue";
import {getAuthUrl} from "@/api/oauth.js";
import {ElMessage, ElMessageBox} from "element-plus";
import {staticFileUrl} from "@/utils/config.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import EditRemarkNameDialog from "@/views/accountIntegration/instagramAccount/dialog/EditRemarkNameDialog.vue";
import AssociatedDrawer from "@/views/accountIntegration/messengerAccount/drawer/AssociatedDrawer.vue";
import {getAuthRedirectUri, normalizeAuthUrl} from "@/utils/oauth.js";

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

const tableRef = ref()
const queryForm = ref({
  name: null, // Instagram账号
  remarkName: null, // 备注名称
  oauthStatus: null, // 授权状态 0-授权无效 1-授权有效
  messengerStatus: null, // 是否接入状态 0-否 1-是
  current: 1, // 当前页码
  pageSize: 20 // 每页条数
})
const dataList = ref([]) // 数据列表
const total = ref(0) // 总数
const loading = ref(false) // 加载状态
const getInstagramUserDataList = async () => {
  try {
    loading.value = true
    const res = await getInstagramUserPage(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
      loading.value = false
    }
  } catch (e) {
    loading.value = false
    console.log(e)
  }
}

// 授权Instagram账号
const redirectUri = getAuthRedirectUri();
const authLink = ref(null);
const handleAuthInstagram = async () => {
  try {
    const res = await getAuthUrl({
      redirectUri: redirectUri,
    })
    if (res.status === 0) {
      authLink.value = normalizeAuthUrl(res.data, redirectUri)
      //在当前窗口打开授权链接
      window.open(authLink.value, '_self')
    }
  } catch (e) {
    console.log(e)
  }
}

// 复制授权链接
const handleCopyLink = async () => {
  try {
    const res = await getAuthUrl({
      redirectUri: redirectUri,
    })
    if (res.status === 0) {
      authLink.value = normalizeAuthUrl(res.data, redirectUri)
      await navigator.clipboard.writeText(authLink.value)
      ElMessage.success(`授权链接已复制`) // 复制成功
    }
  } catch (e) {
    console.log(e)
  }
}

// 同步联系人
const handleSyncContact = (row) => {
  ElMessageBox.confirm(`是否确认同步联系人？`, {
    title: `温馨提示`,
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: `确定`,
    cancelButtonText: `取消`,
  }).then(async () => {
    const res = await syncInstagramUserFans({
      fbPageIds: row.fbPageId
    })
    if (res.status === 0) {
      ElMessage.success(`已加入同步队列，请稍后查看`)
      await getInstagramUserDataList()
    }
  }).catch(() => {
  })
}
// 批量同步联系人
const handleBatchSyncContact = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error(`请至少选择一条数据`)
    return
  }

  const fbPageIds = multipleSelectionList.value.map(item => item.fbPageId)

  ElMessageBox.confirm(`是否确认同步联系人？`, {
    title: `温馨提示`,
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: `确定`,
    cancelButtonText: `取消`,
  }).then(async () => {
    const res = await syncInstagramUserFans({
      fbPageIds: fbPageIds
    })
    if (res.status === 0) {
      ElMessage.success(`已加入同步队列，请稍后查看`)
      tableRef.value.clearSelection()
      await getInstagramUserDataList()
    }
  }).catch(() => {
    tableRef.value.clearSelection()
  })
}

// 是否接入主页状态切换
const switchLoading = ref(false)
const insId = ref(null)
const handleMessengerStatusChange = async (row) => {
  insId.value = row.id

  try {
    if (row.oauthStatus !== 1) {
      ElMessageBox.alert(`该主页授权已失效，无法接入，请重新进行授权。`, {
        title: `温馨提示`,
        type: 'warning',
        showCancelButton: false,
        showConfirmButton: false,
        closeOnClickModal: true
      })
      row.messengerStatus = 0 // 重置状态为否
      return
    }

    switchLoading.value = true
    const res = await instagramUserMessengerSwitch({
      id: row.id,
      messengerStatus: row.messengerStatus
    })
    if (res.status === 0) {
      ElMessage.success(`切换成功`)
      await getInstagramUserDataList()
      switchLoading.value = false
      insId.value = null
    }
  } catch (e) {
    switchLoading.value = false
    insId.value = null
  }
}
// 批量接入主页
const handleBatchEnablePage = async () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error(`请至少选择一条数据`)
    return
  }

  for (const row of multipleSelectionList.value) {
    try {
      const res = await instagramUserMessengerSwitch({
        id: row.id,
        messengerStatus: 1
      })
      if (res.status === 0) {
        ElMessage.success(`${row.name} 主页已成功接入`)
      }
    } catch (e) {
      console.error(`切换 ${row.name} 失败`, e)
    }
  }

  tableRef.value.clearSelection()
  await getInstagramUserDataList()
}
// 批量取消接入主页
const handleBatchCancelPage = async () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error(`请至少选择一条数据`)
    return
  }

  for (const row of multipleSelectionList.value) {
    try {
      const res = await instagramUserMessengerSwitch({
        id: row.id,
        messengerStatus: 0
      })
      if (res.status === 0) {
        ElMessage.success(`${row.name} 主页已取消接入`)
      }
    } catch (e) {
      console.error(`切换 ${row.name} 失败`, e)
    }
  }

  tableRef.value.clearSelection()
  await getInstagramUserDataList()
}
// 删除主页
const handleDeletePage = (row) => {
  ElMessageBox.confirm(`删除后客服人员将无法继续接收和回复消息，是否继续？`, {
    title: `温馨提示`,
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: `确定`,
    cancelButtonText: `取消`,
  }).then(async () => {
    const res = await batchDeleteInstagramUsers({
      ids: row.id
    })
    if (res.status === 0) {
      ElMessage.success(`删除成功`)
      await getInstagramUserDataList()
    }
  }).catch(() => {

  })
}
// 批量删除主页
const handleBatchDelPage = () => {
  if (multipleSelectionList.value.length === 0) {
    ElMessage.error(`请至少选择一条数据`)
    return
  }

  const ids = multipleSelectionList.value.map(item => item.id)

  ElMessageBox.confirm(`删除后客服人员将无法继续接收和回复消息，是否继续？`, {
    title: `温馨提示`,
    type: 'warning',
    showCancelButton: true,
    confirmButtonText: `确定`,
    cancelButtonText: `取消`,
  }).then(async () => {
    const res = await batchDeleteInstagramUsers({
      ids: ids
    })
    if (res.status === 0) {
      ElMessage.success(`删除成功`)
      tableRef.value.clearSelection()
      await getInstagramUserDataList()
    }
  }).catch(() => {
    tableRef.value.clearSelection()
  })
}
// 编辑备注名
const remarkData = ref(null)
const editRemarkVisible = ref(false)
const handleEditRemarkName = (row) => {
  remarkData.value = row
  editRemarkVisible.value = true
}


// 如何集成
const handleIntroduce = () => {

}

// 关联客服
const addAssociatedVisible = ref(false)
const associatedData = ref(null)
const handleAssociate = (row) => {
  row.associateType = 1
  addAssociatedVisible.value = true
  associatedData.value = row
}

// 选中行
const multipleSelectionList = ref([]) // 选中行数据
const handleSelectionChange = (val) => {
  multipleSelectionList.value = val
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getInstagramUserDataList()
}

onMounted(() => {
  // getUrlParams()
  getInstagramUserDataList()
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div class="p-5">
      <div ref="pageControlsRef">
        <el-form :model="queryForm" inline @keyup.enter="getInstagramUserDataList">
          <el-form-item label="Instagram账号：">
          <el-input
              v-model="queryForm.name"
              placeholder="请输入INS账号"
              clearable
              style="width: 150px;"
              @clear="getInstagramUserDataList"
          />
        </el-form-item>
        <el-form-item label="备注名：">
          <el-input
              v-model="queryForm.remarkName"
              placeholder="请输入"
              clearable
              style="width: 150px;"
              @clear="getInstagramUserDataList"
          />
        </el-form-item>
        <el-form-item label="FB授权状态：">
          <el-select
              v-model="queryForm.oauthStatus"
              placeholder="请选择"
              clearable
              style="width: 120px;"
              @clear="getInstagramUserDataList"
              @change="getInstagramUserDataList"
          >
            <el-option label="授权有效" :value="1"/>
            <el-option label="授权失效" :value="0"/>
          </el-select>
        </el-form-item>
        <el-form-item label="是否接入主页：">
          <el-select
              v-model="queryForm.messengerStatus"
              placeholder="请选择"
              clearable
              style="width: 90px;"
              @clear="getInstagramUserDataList"
              @change="getInstagramUserDataList"
          >
            <el-option label="是" :value="1"/>
            <el-option label="否" :value="0"/>
          </el-select>
        </el-form-item>

          <el-form-item>
            <el-button dark color="#5861FE" @click="getInstagramUserDataList">查询</el-button>
          </el-form-item>
        </el-form>

        <div class="flex flex-wrap justify-between items-start gap-3 mb-5">
          <div class="flex flex-wrap items-center gap-2">
            <el-text>更多操作：</el-text>

            <el-dropdown>
              <el-button dark color="#5861FE" @click="handleAuthInstagram">
                <span>授权Instagram账号</span>
                <el-icon class="el-icon--right">
                  <arrow-down/>
                </el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="handleAuthInstagram">授权Instagram账号</el-dropdown-item>
                  <el-dropdown-item @click="handleCopyLink">复制授权链接</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>

            <el-dropdown>
              <el-button dark color="#5861FE">
                <span>批量操作</span>
                <el-icon class="el-icon--right">
                  <arrow-down/>
                </el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="handleBatchSyncContact">同步联系人</el-dropdown-item>
                  <el-dropdown-item @click="handleBatchEnablePage">接入主页</el-dropdown-item>
                  <el-dropdown-item @click="handleBatchCancelPage">取消接入主页</el-dropdown-item>
                  <el-dropdown-item @click="handleBatchDelPage">删除主页</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <el-link type="primary" underline="never" style="margin-left: 10px;" @click="handleIntroduce">如何集成 Instagram？</el-link>
          </div>
        </div>
      </div>

      <div ref="tableWrapperRef">
        <el-table
            ref="tableRef"
            :data="dataList"
            border
            stripe
            style="width: 100%;"
            v-loading="loading"
            :height="tableViewHeight"
            @selectionChange="handleSelectionChange"
        >
        <el-table-column fixed="left" type="selection" width="55" align="center"/>
        <el-table-column type="index" align="center" label="序号" width="55"/>
        <el-table-column align="center" label="Instagram账号" width="200" show-overflow-tooltip>
          <template #default="{row}">
            <div class="flex justify-center items-center gap-2">
              <div class="flex items-center">
                <el-image
                    class="w-6 h-6 rounded-full mr-1"
                    :src="staticFileUrl+row.avatar"
                    alt=""
                    lazy
                >
                  <template #error>
                    <img class="w-6 h-6 rounded-full mr-1" src="@/assets/images/avatar.png" alt=""/>
                  </template>
                </el-image>
              </div>
              <el-text truncated class="text-sm">{{ row.name }}</el-text>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="" align="center" label="备注名" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="flex items-center justify-center">
              <el-text truncated>{{ row.remarkName }}</el-text>
              <el-icon :size="16" class="ml-1 cursor-pointer" @click="handleEditRemarkName(row)">
                <Edit/>
              </el-icon>
            </div>
          </template>
        </el-table-column>
        <el-table-column align="center" label="关联FB公共主页" width="180" show-overflow-tooltip>
          <template #default="{row}">
            <div class="flex flex-col items-center">
              <el-text truncated class="text-sm">{{ row.fbPageName }}</el-text>
              <el-text style="font-size: 12px;color: #999999;" truncated>{{ row.fbPageId }}</el-text>
            </div>
          </template>
        </el-table-column>
        <el-table-column align="center" label="关联客服" width="110" show-overflow-tooltip>
          <template #default="{row}">
            <div class="flex items-center justify-center">
              <el-text truncated class="cursor-pointer" style="color: #5861FE;" @click="handleAssociate(row)">{{ row.associatedQty }}</el-text>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="" align="center" label="客户数" width="100" show-overflow-tooltip>
          <template #default="{row}">
            <div class="flex items-center justify-center">
              <el-text underline="never" class="truncate" style="color: #5861FE;">{{ row.sessionCount }}</el-text>
            </div>
          </template>
        </el-table-column>
        <el-table-column align="center" label="最后沟通时间" width="180" show-overflow-tooltip>
          <template #default="{row}">
            <span>{{ row.lastCommunicationTime }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" label="授权时间" width="180" show-overflow-tooltip>
          <template #default="{row}">
            <span>{{ row.authorizationTime }}</span>
          </template>
        </el-table-column>
        <el-table-column fixed="right" align="center" label="FB授权状态" width="100" show-overflow-tooltip>
          <template #default="{row}">
            <el-tag effect="dark" type="success" v-if="row.oauthStatus === 1">授权有效</el-tag>
            <el-tag effect="dark" type="info" v-else>授权无效</el-tag>
          </template>
        </el-table-column>
        <el-table-column fixed="right" align="center" width="130" show-overflow-tooltip>
          <template #header>
            <div class="flex items-center">
              <span class="text-[#909399]">是否接入主页</span>
              <el-tooltip placement="top">
                <template #content>
                  <div>1、接入Instagram后，可接收来自粉丝的私信与帖子评论消息；</div>
                  <div>2、每接入一个ins账号，需要消耗一个端口，若套餐端口不足，可联系客服。</div>
                </template>
                <el-icon class="ml-1 cursor-pointer" color="#909399">
                  <InfoFilled/>
                </el-icon>
              </el-tooltip>
            </div>
          </template>

          <template #default="{row}">
            <el-switch
                v-model="row.messengerStatus"
                :active-value="1"
                :inactive-value="0"
                :loading="row.id === insId ? switchLoading : false"
                style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                @change="handleMessengerStatusChange(row)"
            />
          </template>
        </el-table-column>
        <el-table-column fixed="right" align="center" label="操作" width="150">
          <template #default="{row}">
            <div class="flex items-center justify-center gap-2">
              <el-link
                  :disabled="row.oauthStatus !== 1"
                  :style="{color: row.oauthStatus !== 1?'#DCDFE6': '#5861FE'}"
                  underline="never"
                  @click="handleSyncContact(row, true)"
              >
                同步联系人
              </el-link>

              <el-dropdown trigger="hover">
                <div class="flex items-center justify-center">
                  <span class="text-[#5861FE]">更多</span>
                  <el-icon :size="16" class="cursor-pointer rotate-90" color="#5861FE">
                    <MoreFilled/>
                  </el-icon>
                </div>

                <template #dropdown>
                  <el-dropdown-menu class="w-full flex flex-col items-center">
                    <el-dropdown-item class="w-full flex justify-center" @click="handleAssociate(row)">
                      <span>关联客服</span>
                    </el-dropdown-item>
                    <el-dropdown-item class="w-full flex justify-center" @click="handleDeletePage(row)">
                      <span>删除主页</span>
                    </el-dropdown-item>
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
            :current-page="queryForm.current"
            :page-size="queryForm.pageSize"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>
    </div>

    <!--编辑备注名对话框-->
    <EditRemarkNameDialog
        :edit-remark-visible="editRemarkVisible"
        :remark-data="remarkData"
        @update:editRemarkVisible="editRemarkVisible = $event"
        @refreshData="getInstagramUserDataList"
    />

    <!--关联客服-->
    <AssociatedDrawer
        :associated-drawer="addAssociatedVisible"
        :associated-data="associatedData"
        @update:associatedDrawer="addAssociatedVisible=$event"
        @refreshData="getInstagramUserDataList"
    />
  </div>
</template>