<script setup>
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {deletePlatformTemplate, getSiteMessages} from "@/api/template.js";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";
import AddTemplate from "@/views/marketingInteraction/massSendTemplate/dialog/AddTemplate.vue";
import TemplateDetail from "@/views/marketingInteraction/massSendTemplate/dialog/TemplateDetail.vue";
import {ElMessage, ElMessageBox} from "element-plus";
import {ref, onMounted} from "vue";
import {VxeColumn, VxeTable} from "vxe-table";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";

const {tableHeight} = useTableHeight();
const translateStore = useTranslateStore()
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 240,
})

const scrollToTop = ref(false)
const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300
})
const tableRef = ref()
const props = defineProps({
  action: {
    type: String,
    default: '',
  }
})
const isSelectMode = computed(() => ['select', 'select2'].includes(props.action))

const emits = defineEmits(["selectTemplateRow"]);

const queryForm = ref({
  createBy: null,
  title: null,
  current: 1,
  size: 100,
})

const loading = ref(false)
const dataList = ref([])
const total = ref(0)
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getSiteMessages(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records.map(item => {
        Object.keys(langList.value.sourceLanguages).forEach(key => {
          if (key !== 'auto' && item.language === key) {
            item.langText = langList.value.sourceLanguages[key]
          }
        })
        return item
      })
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

const langList = computed(() => translateStore.langList)

// 获取客服账号列表
const subAccountList = ref([])
const getSubAccountList = async () => {
  const res = await getSubAccountPageApi({page: {current: 1, size: 9999}})
  if (res.status === 0) {
    subAccountList.value = res.data.records
  }
}

const rowData = ref(null)
const addTemplateVisible = ref(false)
const handleAddTemplate = () => {
  rowData.value = null
  addTemplateVisible.value = true
}

// 查看模板详情
const detailTemplateVisible = ref(false)
const handleTemplateDetail = (row) => {
  rowData.value = row
  detailTemplateVisible.value = true
}

// 复制模板
const handleCopyTemplate = (row) => {
  rowData.value = row
  addTemplateVisible.value = true
}

// 删除模板
const handleDeleteTemplate = (row) => {
  ElMessageBox.confirm(`是否确定删除【${row.title}】？`, '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await deletePlatformTemplate([row.id])
      if (res.status === 0) {
        ElMessage.success('模板已删除');
        await getDataList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

// 选择模板
const handleSelectTemplate = (row) => {
  emits('selectTemplateRow', row)
}

// 分页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getDataList()
  scrollToTop.value = true
}

// 分条
const handleUpdateCurrentSize = (val) => {
  queryForm.value.size = val
  getDataList()
  scrollToTop.value = true
}

onMounted(() => {
  getSubAccountList()
  getDataList()
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div :class="isSelectMode ? 'box-border flex h-full min-h-0 flex-col overflow-hidden p-4' : 'p-4'">
      <div ref="pageControlsRef">
        <el-form class="mb-2" :model="queryForm" inline @submit.prevent="getDataList">
          <el-form-item label="模板名称：">
            <el-input v-model="queryForm.title" placeholder="请输入模板名称" style="width: 200px;" clearable @clear="getDataList"/>
          </el-form-item>

          <el-form-item label="创建人：">
            <el-select
                v-model="queryForm.createBy"
                placeholder="请选择"
                clearable
                style="width: 150px;"
                @change="getDataList"
            >
              <el-option
                  v-for="item in subAccountList"
                  :key="item.id"
                  :label="item.employeeName"
                  :value="item.id"
              />
            </el-select>
          </el-form-item>

          <el-form-item>
            <el-button type="primary" @click="getDataList">查询</el-button>
            <el-button type="primary" @click="handleAddTemplate">新增模板</el-button>
          </el-form-item>
        </el-form>
      </div>

      <div ref="tableWrapperRef" class="flex-1 min-h-0">
        <vxe-table
            ref="tableRef"
            border
            align="center"
            show-overflow
            :data="dataList"
            v-loading="loading"
            :height="tableViewHeight"
            :virtual-y-config="{enabled: true, gt: 50, scrollToTopOnChange: scrollToTop}"
            :tooltip-config="tooltipConfig"
            :row-config="{isHover: true}"
            :column-config="{resizable: true}"
            style="width: 100%"
        >
          <vxe-column type="seq" title="序号" width="60"/>
          <vxe-column field="title" title="模版名称"/>
          <vxe-column field="langText" title="语言"/>
          <vxe-column field="employeeName" title="创建人">
            <template #default="{row}">
              {{ row.employeeName || '-' }}
            </template>
          </vxe-column>
          <vxe-column field="createTime" title="创建时间"/>
          <vxe-column title="操作" width="200" fixed="right">
            <template #default="{row}">
              <div v-if="props.action === 'select' || props.action === 'select2'" class="flex justify-center">
                <span style="color: #5861FE; cursor: pointer; text-decoration: none" @click="handleSelectTemplate(row)">选择</span>
                <span v-if="props.action === 'select2'" style="color: #5861FE; cursor: pointer; text-decoration: none; margin-left: 20px" @click="handleTemplateDetail(row)">查看</span>
              </div>
              <div v-else class="flex justify-center">
                <span style="color: #5861FE; cursor: pointer; text-decoration: none" @click="handleTemplateDetail(row)">查看</span>
                <span style="color: #5861FE; cursor: pointer; text-decoration: none; margin: 0 20px" @click="handleCopyTemplate(row)">复制</span>
                <span style="color: #5861FE; cursor: pointer; text-decoration: none" @click="handleDeleteTemplate(row)">删除</span>
              </div>
            </template>
          </vxe-column>
        </vxe-table>
      </div>

      <div ref="tableFooterRef" :class="isSelectMode ? 'mt-1.5 shrink-0' : ''">
        <pagination
            :class="isSelectMode ? 'flex justify-end' : 'flex justify-end mt-1.5'"
            :total="total"
            :current-page="queryForm.current"
            :page-size="queryForm.size"
            layout="total, sizes, prev, pager, next, jumper"
            @update:currentPage="handleUpdateCurrentPage"
            @update:pageSize="handleUpdateCurrentSize"
        />
      </div>
    </div>

    <AddTemplate
        :row-data="rowData"
        :lang-list="langList"
        :add-template-visible="addTemplateVisible"
        @update:addTemplateVisible="addTemplateVisible = $event"
        @refreshList="getDataList"
    />

    <TemplateDetail
        :row-data="rowData"
        :lang-list="langList"
        :detail-template-visible="detailTemplateVisible"
        @update:detailTemplateVisible="detailTemplateVisible = $event"
    />
  </div>

</template>