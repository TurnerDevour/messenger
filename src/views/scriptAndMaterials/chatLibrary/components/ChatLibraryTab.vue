<script setup>
import {CirclePlusFilled, Delete, Edit} from "@element-plus/icons-vue";
import {ElMessage, ElMessageBox} from "element-plus";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {batDelete, deleteTextscript, deleteType, getAllType, getPublicPage} from "@/api/tenantTextScript.js";
import AddOrUpdateChatLibraryDialog from "@/views/scriptAndMaterials/chatLibrary/dialog/AddOrUpdateChatLibraryDialog.vue";
import AddOrUpdateSpeechDialog from "@/views/scriptAndMaterials/chatLibrary/dialog/AddOrUpdateSpeechDialog.vue";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

const tenantAccountStore = useTenantAccountStore()

const props = defineProps({
  segmentedValue: {
    type: String,
    default: 'public'
  },
})
const {tableHeight} = useTableHeight()
const typeScrollWrapperRef = ref()
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: typeScrollHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: typeScrollWrapperRef,
  minHeight: 180,
  offset: 0,
})
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 220,
})

// 获取话术分组
const typeLoading = ref(false)
const typeList = ref([])
const getTypeList = async () => {
  typeLoading.value = true
  try {
    const res = await getAllType()
    if (res.status === 0) {
      typeList.value = res.data
    }
  } catch (e) {
    console.log(e)
  } finally {
    typeLoading.value = false
  }
}


// 添加分组
const groupRow = ref(null)
const addOrUpdateGroupDialog = ref(false)
const handleAddGroup = () => {
  groupRow.value = null
  addOrUpdateGroupDialog.value = true
}
// 编辑分组
const handleEditGroup = (row) => {
  groupRow.value = row
  addOrUpdateGroupDialog.value = true
}

// 删除分组
const handleDeleteGroup = (row) => {
  ElMessageBox.confirm('确定删除该分组吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    let res = await deleteType({id: row.id})
    try {
      if (res.status === 0) {
        ElMessage.success('删除成功')
        queryForm.value.textscriptTypeId = null
        await getTypeList()
        await getDataList()
      }
    } catch (e) {
      console.log(e)
    }
  }).catch(() => {

  })
}


// 获取话术列表
const queryForm = ref({
  content: null,
  textscriptTypeId: null,
  owner: props.segmentedValue === 'personal' ? tenantAccountStore.userInfo?.id : null,
  pageNum: 1,
  pageSize: 20,
})
const total = ref(0)
const textscriptList = ref([])
const dataLoading = ref(false)
const getDataList = async () => {
  dataLoading.value = true
  try {
    const res = await getPublicPage(queryForm.value)
    if (res.status === 0) {
      textscriptList.value = res.data.records
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    dataLoading.value = false
  }
}

// 切换分组
const handleClickName = (item) => {
  queryForm.value.textscriptTypeId = item.id
  getDataList()
}

// 新增话术
const speechRow = ref(null)
const addOrEditTypeId = ref(null) // 用于新增话术时的分组ID
const addOrUpdateSpeechVisible = ref(false)
const handleAddSpeech = () => {
  speechRow.value = null
  addOrEditTypeId.value = null
  addOrUpdateSpeechVisible.value = true
}
// 编辑话术
const handleEditSpeech = (item) => {
  speechRow.value = item
  addOrEditTypeId.value = item.typeId
  addOrUpdateSpeechVisible.value = true
}

// 选择项
const multiplySelectionList = ref([])
const handleSelectionChange = (val) => {
  multiplySelectionList.value = val
}
// 批量删除
const handleBatchDelete = () => {
  if (multiplySelectionList.value.length === 0) {
    ElMessage.warning('请选择要删除的话术')
    return
  }
  const ids = multiplySelectionList.value.map(item => item.textscriptId)
  ElMessageBox.confirm('确定删除选中的话术吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await batDelete({ids})
      if (res.status === 0) {
        await getDataList()
        ElMessage.success('删除成功')
      }
    } catch (e) {
      console.log(e)
    }
  }).catch(() => {

  })
}

// 话术删除
const handleDelSpeech = (item) => {
  ElMessageBox.confirm('确定删除该话术吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    const res = await deleteTextscript({id: item.textscriptId})
    try {
      if (res.status === 0) {
        await getDataList()
        ElMessage.success('删除成功')
      }
    } catch (e) {
      console.log(e)
    }
  }).catch(() => {

  })
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.pageNum = val
  getDataList()
}

onMounted(() => {
  getTypeList()
  getDataList()
})
</script>

<template>
  <div class="flex h-full">
    <div class="w-56 border mr-2.5">
      <div :class="`flex items-center cursor-pointer h-9 ${queryForm.textscriptTypeId === null ? 'bg-gray-100' : ''}`">
        <div class="text-sm flex-1 ml-2" @click="handleClickName({id: null})">全部分组</div>
        <el-icon size="18" class="cursor-pointer mr-2" color="#5861FE" @click="handleAddGroup">
          <CirclePlusFilled/>
        </el-icon>
      </div>
      <div ref="typeScrollWrapperRef">
        <el-scrollbar v-loading="typeLoading" :max-height="typeScrollHeight">
          <div v-for="item in typeList"
               :key="item.id"
               :class="`flex items-center h-9 cursor-pointer ${queryForm.textscriptTypeId === item.id ? 'bg-gray-100' : ''}`"
          >
            <div class="text-sm flex-1 ml-2 line-clamp-1" @click="handleClickName(item)">{{ item.name }}</div>
            <div class="flex items-center mr-2">
              <el-icon size="16" color="#5861FE" @click="handleEditGroup(item)">
                <Edit/>
              </el-icon>
              <el-icon size="16" class="cursor-pointer ml-1" color="#5861FE" @click="handleDeleteGroup(item)">
                <Delete/>
              </el-icon>
            </div>
          </div>
        </el-scrollbar>
      </div>
    </div>
    <div class="border flex-1 p-2">
      <div ref="pageControlsRef">
        <el-form :model="queryForm" inline @submit.prevent="getDataList">
          <el-form-item label="话术内容">
            <el-input
                v-model="queryForm.content"
                placeholder="请输入"
                style="width: 150px;"
                clearable
                @clear="getDataList"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="getDataList">查询</el-button>
            <el-button type="primary" @click="handleAddSpeech">新增</el-button>
          </el-form-item>
        </el-form>

        <div class="flex items-center mb-5">
          <el-text>更多操作：</el-text>
          <el-button type="primary" @click="handleBatchDelete">批量删除</el-button>
        </div>
      </div>

      <div ref="tableWrapperRef">
        <el-table
            v-loading="dataLoading"
            :data="textscriptList"
            :height="tableViewHeight"
            border
            style="width: 100%;"
            @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55" header-align="center" align="center"/>
          <el-table-column type="index" label="序号" width="55" header-align="center" align="center"/>
          <el-table-column prop="textscriptTypeName" label="话术分组名称" header-align="center" align="center" width="180" show-overflow-tooltip/>
          <el-table-column prop="content" label="话术内容" header-align="center" align="left"/>
          <el-table-column label="操作" header-align="center" align="center" width="120">
            <template #default="{row}">
              <el-link type="primary" underline="never" class="mr-3" @click="handleEditSpeech(row)">编辑</el-link>
              <el-link type="primary" underline="never" @click="handleDelSpeech(row)">删除</el-link>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div ref="tableFooterRef">
        <pagination
            class="flex justify-end mt-1.5"
            :total="total"
            :current-page="queryForm.pageNum"
            :page-size="queryForm.pageSize"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>
    </div>




    <AddOrUpdateChatLibraryDialog
        :addOrUpdateChatLibraryVisible="addOrUpdateGroupDialog"
        :groupRow="groupRow"
        :owner="props.segmentedValue === 'personal' ? 1 : null"
        @update:addOrUpdateChatLibraryVisible="addOrUpdateGroupDialog=$event"
        @refresh="getTypeList"
    />

    <!--新增/编辑话术-->
    <add-or-update-speech-dialog
        :add-or-update-speech-visible="addOrUpdateSpeechVisible"
        :owner="segmentedValue === 'personal' ? 1 : null"
        :speech-row="speechRow"
        :textscript-type-id="addOrEditTypeId"
        @refresh="getDataList"
        @update:addOrUpdateSpeechVisible="addOrUpdateSpeechVisible = $event"
    />
  </div>
</template>