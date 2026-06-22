<script setup>
import {listAllTags} from "@/api/userTag.js";
import AddOrEditPersonalLabelDialog from "@/views/myClient/labelSetting/dialog/AddOrEditPersonalLabelDialog.vue";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {CirclePlus, Search} from "@element-plus/icons-vue";

const sessionStore = useSessionStore()
const tenantAccountStore = useTenantAccountStore()

const props = defineProps({
  checkTagIds: Array,
  setTagVisible: Boolean
})
const emit = defineEmits(['update:setTagVisible', 'setTagData'])

const normalizeTagId = (id) => String(id)
const hasTagId = (list, id) => list.some(tagId => normalizeTagId(tagId) === normalizeTagId(id))
const pushUniqueTagId = (list, id) => {
  if (!hasTagId(list, id)) {
    list.push(id)
  }
}
const removeTagId = (list, id) => list.filter(tagId => normalizeTagId(tagId) !== normalizeTagId(id))
const hasTagItem = (list, id) => list.some(tag => normalizeTagId(tag.id) === normalizeTagId(id))
const pushUniqueTagItem = (list, item) => {
  if (!hasTagItem(list, item.id)) {
    list.push(item)
  }
}
const removeTagItem = (list, id) => list.filter(tag => normalizeTagId(tag.id) !== normalizeTagId(id))

const canShowPersonalTags = computed(() => {
  const currentOwner = sessionStore.detailInfo?.owner
  const currentUserId = tenantAccountStore.userInfo?.id

  if (currentOwner == null || currentUserId == null) {
    return false
  }

  return String(currentOwner) === String(currentUserId)
})

const syncCollapseValue = () => {
  collapseValue.value = canShowPersonalTags.value ? ['commonTag', 'privateTag'] : ['privateTag']
}


watch(() => props.setTagVisible, async (newVal) => {
  if (newVal) {
    syncCollapseValue()
    await getTagList(props.checkTagIds)
  }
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
const lockedTagIdList = ref([]) // 受限模式下初始回显的标签id（包含隐藏标签）
const lockedCommonTagIdList = ref([]) // 受限模式下初始回显且可见的公共标签id
const lockedHiddenTagList = ref([]) // 受限模式下初始回显但不可见的标签

const isLockedCommonTag = (item) => !canShowPersonalTags.value && hasTagId(lockedCommonTagIdList.value, item.id)

const applyCheckedTags = (tagIds = []) => {
  const selectedIds = Array.isArray(tagIds) ? [...new Set(tagIds)] : []

  checkedTagIdList.value = []
  checkedPrivateTagList.value = []
  checkedCommonTagList.value = []
  lockedTagIdList.value = canShowPersonalTags.value ? [] : [...selectedIds]
  lockedCommonTagIdList.value = []
  lockedHiddenTagList.value = []

  personTagList.value.forEach(item => {
    item.checked = false
  })
  commonTagList.value.forEach(item => {
    item.checked = false
  })

  selectedIds.forEach(id => {
    const personTag = personTagList.value.find(item => normalizeTagId(item.id) === normalizeTagId(id))
    if (personTag) {
      pushUniqueTagId(checkedTagIdList.value, personTag.id)

      if (canShowPersonalTags.value) {
        personTag.checked = true
        pushUniqueTagItem(checkedPrivateTagList.value, personTag)
      } else {
        pushUniqueTagItem(lockedHiddenTagList.value, personTag)
      }
      return
    }

    const commonTag = commonTagList.value.find(item => normalizeTagId(item.id) === normalizeTagId(id))
    if (commonTag) {
      commonTag.checked = true
      pushUniqueTagId(checkedTagIdList.value, commonTag.id)
      pushUniqueTagItem(checkedCommonTagList.value, commonTag)

      if (!canShowPersonalTags.value) {
        pushUniqueTagId(lockedCommonTagIdList.value, commonTag.id)
      }
      return
    }

    pushUniqueTagId(checkedTagIdList.value, id)
  })
}

// 查询标签列表（个人和公共标签）
const getTagList = async (selectedTagIds = props.checkTagIds) => {
  try {
    const res = await listAllTags()
    const data = (res?.data || []).map(item => ({...item, checked: false}))
    personTagList.value = data.filter(item => item.owner != null)
    commonTagList.value = data.filter(item => item.owner == null)
    syncCollapseValue()
    applyCheckedTags(selectedTagIds)
    handleSearchTag(tagName.value)
  } catch (e) {
    console.log(e)
  }
}

const handleRefreshTagList = async () => {
  await getTagList(checkedTagIdList.value)
}
// 选择个人标签
const onChangePersonTag = (item) => {
  if (!canShowPersonalTags.value) return
  item.checked = !item.checked

  if (item.checked) {
    pushUniqueTagId(checkedTagIdList.value, item.id)
    pushUniqueTagItem(checkedPrivateTagList.value, item)
  } else {
    checkedTagIdList.value = removeTagId(checkedTagIdList.value, item.id)
    checkedPrivateTagList.value = removeTagItem(checkedPrivateTagList.value, item.id)
  }
}
// 选择公共标签
const onChangeCommonTag = (item) => {
  if (item.checked && isLockedCommonTag(item)) return

  item.checked = !item.checked
  if (item.checked) {
    pushUniqueTagId(checkedTagIdList.value, item.id)
    pushUniqueTagItem(checkedCommonTagList.value, item)
  } else {
    checkedTagIdList.value = removeTagId(checkedTagIdList.value, item.id)
    checkedCommonTagList.value = removeTagItem(checkedCommonTagList.value, item.id)
  }
}
// 搜索标签
const handleSearchTag = (val) => {
  const keyword = String(val || '').trim()
  const like = (s) => String(s ?? '').includes(keyword)

  filteredPersonTagList.value = canShowPersonalTags.value
      ? personTagList.value.filter(item => like(item.tagText))
      : []
  filteredCommonTagList.value = commonTagList.value.filter(item => like(item.tagText))
}

// 显示设置标签个人弹窗
const rowData = ref(null)
const setPersonTagVisible = ref(false)
const handleSetTag = () => {
  rowData.value = null
  setPersonTagVisible.value = true
}

// 确定
const handleConfirm = () => {
  let tagList = canShowPersonalTags.value
      ? checkedPrivateTagList.value.concat(checkedCommonTagList.value)
      : lockedHiddenTagList.value.concat(checkedCommonTagList.value)

  const finalTagIds = canShowPersonalTags.value
      ? [...checkedTagIdList.value]
      : [...lockedTagIdList.value]

  if (!canShowPersonalTags.value) {
    checkedCommonTagList.value.forEach(item => {
      pushUniqueTagId(finalTagIds, item.id)
    })
  }

  emit('setTagData', {'tagList': tagList, 'tagIds': finalTagIds})

  handleClose()
}
// 关闭
const handleClose = () => {
  emit('update:setTagVisible', false)
  tagName.value = ''
  checkedTagIdList.value = []
  checkedPrivateTagList.value = []
  checkedCommonTagList.value = []
  lockedTagIdList.value = []
  lockedCommonTagIdList.value = []
  lockedHiddenTagList.value = []
}
</script>

<template>
  <CustomDialog
      :model-value="setTagVisible"
      :show-footer="true"
      width="70%"
      title="筛选标签"
      show-close-btn-color
      @close="handleClose"
      @confirm="handleConfirm"
      @keyup.enter="handleConfirm"
  >

    <div class="flex  h-[60vh] p-5">
      <!--未选列表-->
      <div class="w-2/3 h-full overflow-y-auto border">
        <div class="h-12 border-b flex items-center bg-gray-100">
          <p class="ml-4">待选列表</p>
        </div>

        <div class="my-2 w-full flex flex-col">
          <div class="flex w-full justify-center">
            <el-input v-model="tagName" placeholder="请输入标签名称搜索" :prefix-icon="Search" style="width: 80%; padding-bottom: 5px;" @input="handleSearchTag"/>
          </div>
          <div class="px-2">
            <el-collapse v-model="collapseValue" :accordion="false">
              <el-collapse-item v-if="canShowPersonalTags" name="commonTag">
                <template #title>
                  <div class="w-full flex">
                    <div class="text-left">个人标签</div>
                    <div class="flex items-center ml-2">
                      <el-link style="color: #aaaaaa;font-size: 18px;" underline="never" :icon="CirclePlus" @click.stop.prevent="handleSetTag"/>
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
                    :style="`${item.checked ? 'background-color:#5861FE;color: #FFFFFF;' : ''}${isLockedCommonTag(item) ? ';cursor:not-allowed;' : ''}`"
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
        <div v-if="canShowPersonalTags" class="">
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
            <el-tag v-for="item in checkedCommonTagList" :key="item.id" class="m-1" :closable="!isLockedCommonTag(item)" type="warning" @close="onChangeCommonTag(item)">
              {{ item.tagText }}
            </el-tag>
          </div>
        </div>
      </div>
    </div>
  </CustomDialog>

  <AddOrEditPersonalLabelDialog
      :add-or-edit-label-visible="setPersonTagVisible"
      :row-data="rowData"
      @update:addOrEditLabelVisible="setPersonTagVisible = $event"
      @refreshData="handleRefreshTagList"
  />
</template>
