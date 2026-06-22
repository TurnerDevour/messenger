<script setup>
import {InfoFilled} from "@element-plus/icons-vue";
import {batchAddUserTags, batchOverrideUserTags, listAllTags} from "@/api/userTag.js";
import {ElMessage} from "element-plus";
import AddOrEditPersonalLabelDialog from "@/views/myClient/labelSetting/dialog/AddOrEditPersonalLabelDialog.vue";

const props = defineProps({
  setTagVisible: Boolean,
  checkedCustomerList: Array,
  selectedCount: {
    type: Number,
    default: 0,
  },
  queryCondition: {
    type: Object,
    default: null,
  }
})
const emit = defineEmits(['update:setTagVisible', 'refresh'])

watch(() => props.setTagVisible, async (newVal) => {
  if (newVal) {
    await getTagList()
    form.value.queryCondition = props.queryCondition ? {...props.queryCondition} : null
    form.value.limit = props.queryCondition ? props.selectedCount : 0
  }
})

const formRef = ref()
const form = ref({
  setType: 'append',
  queryCondition: null,
  limit: 0,
})

const tagName = ref('')
const collapseValue = ref(['commonTag', 'privateTag']);
const personTagList = ref([])   // 个人标签（owner != null）
const commonTagList = ref([])
const checkedTagIdList = ref([]) // 选中的标签id
const checkedCommonTagList = ref([]) // 选中的公共标签
const checkedPrivateTagList = ref([]) // 选中的个人标签
const filteredPersonTagList = ref([]); // 个人标签搜索结果
const filteredCommonTagList = ref([]); // 公共标签搜索结果

// 查询标签列表（个人和公共标签）
const getTagList = async () => {
  try {
    const res = await listAllTags()
    const data = (res?.data || []).map(item => ({...item, checked: false}))
    personTagList.value = data.filter(item => item.owner != null)
    commonTagList.value = data.filter(item => item.owner == null)
    filteredPersonTagList.value = personTagList.value
    filteredCommonTagList.value = commonTagList.value

    checkedTagIdList.value = []
    checkedPrivateTagList.value = []
    checkedCommonTagList.value = []
    props.checkTagIds?.forEach(id => {
      let personTag = personTagList.value.find(item => item.id === id)
      if (personTag) {
        personTag.checked = true
        checkedTagIdList.value.push(personTag.id)
        checkedPrivateTagList.value.push(personTag)
      }
      let commonTag = commonTagList.value.find(item => item.id === id)
      if (commonTag) {
        commonTag.checked = true
        checkedTagIdList.value.push(commonTag.id)
        checkedCommonTagList.value.push(commonTag)
      }
    })
  } catch (e) {
    console.log(e)
  }
}
// 选择个人标签
const onChangePersonTag = (item) => {
  item.checked = !item.checked

  if (item.checked) {
    checkedTagIdList.value.push(item.id)
    checkedPrivateTagList.value.push(item)
  } else {
    checkedTagIdList.value = checkedTagIdList.value.filter(id => id !== item.id)
    checkedPrivateTagList.value = checkedPrivateTagList.value.filter(tag => tag.id !== item.id)
  }
}
// 选择公共标签
const onChangeCommonTag = (item) => {
  item.checked = !item.checked
  if (item.checked) {
    checkedTagIdList.value.push(item.id)
    checkedCommonTagList.value.push(item)
  } else {
    checkedTagIdList.value = checkedTagIdList.value.filter(id => id !== item.id)
    checkedCommonTagList.value = checkedCommonTagList.value.filter(tag => tag.id !== item.id)
  }
}
// 搜索标签
const handleSearchTag = (val) => {
  const keyword = String(val || '').trim()
  const like = (s) => String(s ?? '').includes(keyword)

  filteredPersonTagList.value = personTagList.value.filter(item => like(item.tagText))
  filteredCommonTagList.value = commonTagList.value.filter(item => like(item.tagText))
}

// 显示设置标签个人弹窗
const rowData = ref(null)
const setPersonTagVisible = ref(false)
const handleSetTag = () => {
  rowData.value = null
  setPersonTagVisible.value = true
}


const handleClose = () => {
  tagName.value = ''
  checkedTagIdList.value = []
  personTagList.value = []
  commonTagList.value = []
  checkedCommonTagList.value = []
  checkedPrivateTagList.value = []
  filteredPersonTagList.value = []
  filteredCommonTagList.value = []
  form.value.queryCondition = null
  form.value.limit = 0
  emit('update:setTagVisible', false)
}

const loading = ref(false)
const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (checkedTagIdList.value.length <= 0) {
      ElMessage.error('请至少选择一个标签')
      return
    }

    if (valid) {
      const data = {
        tagIds: checkedTagIdList.value
      }

      if (form.value.queryCondition) {
        data.queryCondition = form.value.queryCondition
        data.limit = form.value.limit
      } else {
        data.userList = props.checkedCustomerList.map(item => {
          return {
            channelId: item.channelId,
            channelUserId: item.channelUserId
          }
        })
      }

      try {
        loading.value = true
        let res
        form.value.setType === 'append' ? res = await batchAddUserTags(data) : res = await batchOverrideUserTags(data)
        if (res.status === 0) {
          ElMessage.success('标签设置成功')
          emit('refresh')
          handleClose()
        }
      } catch (e) {
        console.log(e)
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="setTagVisible"
      :show-footer="true"
      title="打标签"
      width="50%"
      :confirm-loading="loading"
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <div class="pt-2 px-4">
      <el-form ref="formRef" :model="form">
        <el-form-item label="设置方式：">
          <div class="flex items-center">
            <el-radio-group v-model="form.setType">
              <el-radio value="append" label="追加标签"/>
              <el-radio value="override" label="覆盖标签"/>
            </el-radio-group>
            <el-tooltip
                class="box-item"
                effect="dark"
                placement="top"
            >
              <template #content>
                <div>【标签追加】将不影响已有标签，只打上新的标签；</div>
                <div>【覆盖标签】将对客户打上所选标签，原有的其它标签将被清除</div>
              </template>
              <el-icon size="16" color="#999999" class="ml-2">
                <InfoFilled/>
              </el-icon>
            </el-tooltip>
          </div>
        </el-form-item>
      </el-form>

      <div class="flex  h-[60vh] px-5">
        <!--未选列表-->
        <div class="w-2/3 h-full overflow-y-auto border">
          <div class="h-12 border-b flex items-center bg-gray-100">
            <p class="ml-4">待选列表</p>
          </div>

          <div class="my-2 w-full flex flex-col">
            <div class="flex w-full justify-center">
              <el-input v-model="tagName" placeholder="请输入标签名称搜索" prefix-icon="Search" style="width: 80%; padding-bottom: 5px;" @input="handleSearchTag"/>
            </div>
            <div class="px-2">
              <el-collapse v-model="collapseValue" :accordion="false">
                <el-collapse-item name="commonTag">
                  <template #title>
                    <div class="w-full flex">
                      <div class="text-left">个人标签</div>
                      <div class="flex items-center ml-2">
                        <el-link style="color: #aaaaaa;font-size: 18px;" underline="never" icon="CirclePlus" @click.stop.prevent="handleSetTag"/>
                      </div>
                    </div>
                  </template>
                  <el-check-tag
                      class="m-1"
                      v-for="item in filteredPersonTagList"
                      :key="item.id"
                      :checked="item.checked"
                      :style="`${item.checked ? 'background-color:#5861FE;color: #FFFFFF;' : ''}`"
                      @change="onChangePersonTag(item)"
                  >
                    {{ item.tagText }}
                  </el-check-tag>
                </el-collapse-item>

                <el-collapse-item name="privateTag" title="公共标签">
                  <el-check-tag
                      v-for="item in filteredCommonTagList"
                      :key="item.id"
                      :checked="item.checked"
                      :style="`${item.checked ? 'background-color:#5861FE;color: #FFFFFF;' : ''}`"
                      class="m-1"
                      @change="onChangeCommonTag(item)"
                  >
                    {{ item.tagText }}
                  </el-check-tag>
                </el-collapse-item>
              </el-collapse>
            </div>
          </div>
        </div>
        <!--已选列表-->
        <div class="w-1/3 h-full overflow-y-auto border ml-1">
          <div class="h-12 border-b flex items-center bg-gray-100">
            <p class="ml-4">已选列表</p>
          </div>

          <!--个人标签-->
          <div class="">
            <div class="flex items-center h-10 text-xs border-b">
              <p class="ml-4">个人标签</p>
            </div>
            <div class="my-2 w-full flex justify-start flex-wrap">
              <el-tag v-for="item in checkedPrivateTagList" :key="item.id" class="m-1" closable type="primary" @close="onChangePersonTag(item)">
                {{ item.tagText }}
              </el-tag>
            </div>
          </div>

          <!--公共标签-->
          <div class="">
            <div class="flex items-center h-10 text-xs border-b">
              <p class="ml-4">公共标签</p>
            </div>
            <div class="my-2 w-full flex justify-start flex-wrap">
              <el-tag v-for="item in checkedCommonTagList" :key="item.id" class="m-1" closable type="warning" @close="onChangeCommonTag(item)">
                {{ item.tagText }}
              </el-tag>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-2 px-5">
        <el-text type="info">已选 {{ selectedCount }} 个客户</el-text>
      </div>
    </div>
  </CustomDialog>

  <AddOrEditPersonalLabelDialog
      :add-or-edit-label-visible="setPersonTagVisible"
      :row-data="rowData"
      @update:addOrEditLabelVisible="setPersonTagVisible = $event"
      @refreshData="getTagList"
  />
</template>

<style scoped lang="scss">

</style>
