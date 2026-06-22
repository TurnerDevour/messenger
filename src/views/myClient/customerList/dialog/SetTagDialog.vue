<script setup>
import {InfoFilled} from "@element-plus/icons-vue";
import {batchAddUserTags, batchOverrideUserTags, listAllTags} from "@/api/userTag.js";
import {ElMessage} from "element-plus";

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
const tagList = ref([])
const checkedTagIdList = ref([]) // 选中的标签id
const checkedTagList = ref([]) // 选中的标签
const filteredTagList = ref([])
const getTagList = async () => {
  try {
    const res = await listAllTags()
    tagList.value = (res?.data || []).map(item => ({...item, checked: false})).filter(item => !item.owner)
    filteredTagList.value = tagList.value
  } catch (e) {
    console.log(e)
  }
}

// 选择标签
const onChangeTag = (item) => {
  item.checked = !item.checked

  if (item.checked) {
    checkedTagIdList.value.push(item.id)
    checkedTagList.value.push(item)
  } else {
    checkedTagIdList.value = checkedTagIdList.value.filter(id => id !== item.id)
    checkedTagList.value = checkedTagList.value.filter(tag => tag.id !== item.id)
  }
}

// 搜索标签
const handleSearchTag = (val) => {
  const keyword = String(val || '').trim()
  const like = (s) => String(s ?? '').includes(keyword)

  filteredTagList.value = tagList.value.filter(item => like(item.tagText))
}

const handleClose = () => {
  tagName.value = ''
  checkedTagIdList.value = []
  checkedTagList.value = []
  filteredTagList.value = []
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

      loading.value = true
      try {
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
    <div class="pt-4 px-4">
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

      <!--未选列表-->
      <div class="w-full h-full overflow-y-auto border">
        <div class="my-2 w-full flex flex-col">
          <div class="flex w-full justify-center">
            <el-input v-model="tagName" placeholder="请输入标签名称搜索" prefix-icon="Search" style="width: 80%; padding-bottom: 5px;" @input="handleSearchTag"/>
          </div>
          <div class="">
            <el-check-tag
                class="m-1"
                v-for="item in filteredTagList"
                :key="item.id"
                :checked="item.checked"
                :style="`${item.checked ? 'background-color:#5861FE;color: #FFFFFF;' : ''}`"
                @change="onChangeTag(item)"
            >
              {{ item.tagText }}
            </el-check-tag>
          </div>
        </div>
      </div>

      <div class="mt-2">
        <el-text type="info">已选 {{ selectedCount }} 个客户</el-text>
      </div>
    </div>
  </CustomDialog>
</template>

<style scoped lang="scss">

</style>
