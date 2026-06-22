<script setup>
import {getChannelPage} from "@/api/tenantInfo.js";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {listAllTags} from "@/api/userTag.js";

const props = defineProps({
  dynamicCondition: {
    type: Object,
    default: () => ({
      channelIds: [],// 社媒账号
      owners: [], //接待客服
      tagIds: [], // 值包含标签
      notTagIds: [], // 值不包含标签
      lastChatTime: null, // 最近一次聊天时间-开始
      lastChatTimeEnd: null, // 最近一次聊天时间-结束
      createTime: null, // 会话创建时间-开始
      createTimeEnd: null, // 会话创建时间-结束
    })
  }
})

const emit = defineEmits(['confirm', 'close'])

const form = ref({
  channelIds: [],// 社媒账号
  owners: [], //接待客服
  tagIds: [], // 值包含标签
  notTagIds: [], // 值不包含标签
  lastChatTime: null, // 最近一次聊天时间-开始
  lastChatTimeEnd: null, // 最近一次聊天时间-结束
  createTime: null, // 会话创建时间-开始
  createTimeEnd: null, // 会话创建时间-结束
})

const createDefaultDynamicConditionForm = () => ({
  channelIds: [],
  owners: [],
  tagIds: [],
  notTagIds: [],
  lastChatTime: null,
  lastChatTimeEnd: null,
  createTime: null,
  createTimeEnd: null,
})

const normalizeIdList = (value) => {
  if (!Array.isArray(value)) {
    return []
  }

  return [...new Set(value.filter(item => item !== undefined && item !== null && item !== ''))]
}

const normalizeChannelIds = (dynamicCondition) => {
  return normalizeIdList(dynamicCondition?.channelIds)
}

const syncDynamicCondition = () => {
  const dynamicCondition = props.dynamicCondition || {}

  form.value = {
    ...createDefaultDynamicConditionForm(),
    ...dynamicCondition,
    channelIds: normalizeChannelIds(dynamicCondition),
    owners: normalizeIdList(dynamicCondition.owners),
    tagIds: normalizeIdList(dynamicCondition.tagIds),
    notTagIds: normalizeIdList(dynamicCondition.notTagIds),
  }

  dateConversationRange.value = form.value.lastChatTime && form.value.lastChatTimeEnd
      ? [form.value.lastChatTime, form.value.lastChatTimeEnd]
      : null
  dateCreateTimeRange.value = form.value.createTime && form.value.createTimeEnd
      ? [form.value.createTime, form.value.createTimeEnd]
      : null
}

// 获取社媒账号列表
const checkAll = ref(false)
const indeterminate = ref(false)
const channelList = ref([])
const updateSelectionStatus = () => {
  const selectedCount = form.value.channelIds.length
  const totalCount = channelList.value.length

  if (selectedCount === 0) {
    checkAll.value = false
    indeterminate.value = false
  } else if (totalCount > 0 && selectedCount === totalCount) {
    checkAll.value = true
    indeterminate.value = false
  } else {
    checkAll.value = false
    indeterminate.value = true
  }
}

const handleCheckAll = (val) => {
  indeterminate.value = false
  if (val) {
    form.value.channelIds = channelList.value.map((item) => item.channelId)
    console.log(form.value.channelIds)
  } else {
    form.value.channelIds = []
  }
}

const getChannelList = async () => {
  try {
    const res = await getChannelPage({
      current: 1,
      size: 9999,
    })
    if (res.status === 0) {
      channelList.value = res.data.records
      syncDynamicCondition()
    }
  } catch (e) {
    console.log(e)
  }
}

// 获取接待客服列表
const subAccountList = ref([])
const getSubAccountList = async () => {
  const res = await getSubAccountPageApi({page: {current: 1, size: 9999}})
  if (res.status === 0) {
    subAccountList.value = res.data.records
  }
}

// 获取所有标签列表
const tagType1 = ref(1)
const tagType2 = ref(2)
const allTagList = ref([])
const getTagList = async () => {
  try {
    const res = await listAllTags()
    allTagList.value = res.data
  } catch (e) {
    console.log(e)
  }
}

const dateConversationRange = ref(null)
const handleConversationDateChange = (val) => {
  if (val) {
    form.value.lastChatTime = val[0]
    form.value.lastChatTimeEnd = val[1]
  } else {
    form.value.lastChatTime = null
    form.value.lastChatTimeEnd = null
  }
}

const dateCreateTimeRange = ref(null)
const handleCreateTimeDateChange = (val) => {
  if (val) {
    form.value.createTime = val[0]
    form.value.createTimeEnd = val[1]
  } else {
    form.value.createTime = null
    form.value.createTimeEnd = null
  }
}

watch(() => props.dynamicCondition, () => {
  syncDynamicCondition()
}, {
  immediate: true,
  deep: true
})
watch(() => form.value.channelIds, () => {
  updateSelectionStatus()
}, {
  deep: true,
  immediate: true
})
watch(() => channelList.value.length, () => {
  updateSelectionStatus()
})

const handleConfirm = () => {
  emit("confirm", {
    ...createDefaultDynamicConditionForm(),
    ...form.value,
    channelIds: [...form.value.channelIds],
    owners: [...form.value.owners],
    tagIds: [...form.value.tagIds],
    notTagIds: [...form.value.notTagIds],
  })
  handleClose()
}

const handleClose = () => {
  form.value = createDefaultDynamicConditionForm()
  dateConversationRange.value = null
  dateCreateTimeRange.value = null
  emit("close")
}

const getDataList = () => {
  getChannelList()
  getSubAccountList()
  getTagList()
}

defineExpose({
  getDataList
})
</script>

<template>
  <div class="relative h-[92vh]">
    <el-alert title="按条件动态群发：指每次群发前，系统会按条件来动态查询用户，并对符合条件的进行群发。" type="primary" show-icon :closable="false"/>

    <el-form :model="form" class="mt-4" label-width="120px">
      <el-form-item label="社媒账号：">
        <el-select
            v-model="form.channelIds"
            multiple
            filterable
            collapse-tags
            :max-collapse-tags="10"
            placeholder="请选择社媒账号"
            style="width: 500px"
        >
          <template #header>
            <el-checkbox
                v-model="checkAll"
                :indeterminate="indeterminate"
                @change="handleCheckAll"
            >
              全部
            </el-checkbox>
          </template>
          <el-option
              v-for="item in channelList"
              :key="item.channelId"
              :label="item.channelName"
              :value="item.channelId"
              style="padding: 0 10px;"
          >
            <div class="flex w-full min-w-0 items-center justify-between gap-2">
              <span class="flex-1 line-clamp-1">{{ item.channelName }}</span>
              <el-tag
                  v-if="item?.channelAccountsStatus?.messengerStatus !== 1"
                  size="small"
                  type="info"
                  round
                  class="shrink-0"
              >
                无效
              </el-tag>
            </div>
          </el-option>
        </el-select>
        <span class="mx-2 text-xs flex items-center">且</span>
      </el-form-item>

      <el-form-item label="接待客服：">
        <el-select
            v-model="form.owners"
            placeholder="请选择"
            clearable
            collapse-tags
            :max-collapse-tags="10"
            multiple
            style="width: 500px"
        >
          <el-option
              v-for="item in subAccountList"
              :key="item.id"
              :label="item.employeeName"
              :value="item.id"
          />
        </el-select>
        <span class="mx-2 text-xs flex items-center">且</span>
      </el-form-item>

      <el-form-item label="标签：">
        <div class="flex flex-col w-full space-y-2">
          <div class="flex">
            <el-select disabled v-model="tagType1" placeholder="请选择" style="width: 100px">
              <el-option label="值包含" :value="1"/>
            </el-select>
            <el-select
                v-model="form.tagIds"
                placeholder="请选择"
                multiple
                clearable
                collapse-tags
                :max-collapse-tags="5"
                style="width: 400px;"
            >
              <el-option
                  v-for="item in allTagList"
                  :key="item.id"
                  :label="item.tagText"
                  :value="item.id"
              />
            </el-select>

            <span class="mx-2 text-xs flex items-center">且</span>
          </div>

          <div class="flex">
            <el-select disabled v-model="tagType2" placeholder="请选择" style="width: 100px">
              <el-option label="值不包含" :value="2"/>
            </el-select>
            <el-select
                v-model="form.notTagIds"
                placeholder="请选择"
                multiple
                clearable
                collapse-tags
                :max-collapse-tags="5"
                style="width: 400px;"
            >
              <el-option
                  v-for="item in allTagList"
                  :key="item.id"
                  :label="item.tagText"
                  :value="item.id"
              />
            </el-select>

            <span class="mx-2 text-xs flex items-center">且</span>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="最后沟通时间：">
        <div class="">
          <el-date-picker
              v-model="dateConversationRange"
              type="datetimerange"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleConversationDateChange"
              style="width: 500px"
          />
        </div>

        <span class="mx-2 text-xs flex items-center">且</span>
      </el-form-item>

      <el-form-item label="会话创建时间：">
        <div class="">
          <el-date-picker
              v-model="dateCreateTimeRange"
              type="datetimerange"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleCreateTimeDateChange"
              style="width: 500px"
          />
        </div>
      </el-form-item>
    </el-form>

    <div class="w-full absolute bottom-0">
      <el-button color="#5861FE" @click="handleConfirm">保存条件</el-button>
      <el-button color="#5861FE" plain @click="handleClose">取消</el-button>
    </div>
  </div>
</template>

<style scoped lang="scss">

</style>
