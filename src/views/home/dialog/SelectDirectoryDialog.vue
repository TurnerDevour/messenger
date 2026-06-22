<script setup>
import {tenantMaterialCollectFromMsgApi, tenantMaterialGetDirListApi} from "@/api/tenantMaterial.js";
import {ElMessage} from "element-plus";
import {Picture as IconPicture} from "@element-plus/icons-vue";
import foldImage from "@/assets/images/fold.png";

const props = defineProps({
  dialogVisible: Boolean,
  owner: [Number, String],
  msgType: [Number, String],
  msgPathList: [Array, String]
})
const emit = defineEmits(['update:dialogVisible'])

watch(() => props.dialogVisible, (val) => {
  if (val) {
    getAssetsList()
    form.value.dictionaryName = foldList.value[foldList.value.length - 1].name
  }
})

const formRef = ref()
const inputRef = ref()
const form = ref({
  dictionaryId: '',
  dictionaryName: '',
})
const rules = ref({
  dictionaryId: [
    {required: false, message: '请选择文件夹', trigger: 'change'}
  ]
})
const handleInputChange = () => {
  parentId.value = foldList.value[foldList.value.length - 1].id
  getAssetsList()
}
const handleBlur = () => {
  if (form.value.dictionaryName === '') {
    form.value.dictionaryName = foldList.value[foldList.value.length - 1].name
  }
}

//获取素材库列表
let assetsList = ref([])
let parentId = ref(null)
const getAssetsList = async () => {
  const res = await tenantMaterialGetDirListApi({
    type: props.msgType,
    name: form.value.dictionaryName,
    orderType: 2,
    owner: props.owner === 2 ? null : 1,
    parentId: parentId.value
  })
  if (res.status === 0) {
    assetsList.value = res.data
  }
}


// 单击文件夹
const handleFoldClick = (item) => {
  parentId.value = item.id
  form.value.dictionaryId = item.id
  form.value.dictionaryName = item.name
}
// 双击文件夹
let foldList = ref([
  {
    id: null,
    name: '全部文件'
  }
])
const handleFoldDbClick = (item) => {
  parentId.value = item.id
  foldList.value.push({
    id: item.id,
    name: item.name
  })
  form.value.dictionaryName = ''
  getAssetsList()
  form.value.dictionaryName = item.name
}
//点击导航
const handleBreadcrumbClick = (item) => {
  //点击文件夹导航就返 回上一级或者返回多级，parentId传上一级的目录id，如果是顶级目录传null
  parentId.value = item.id
  let index = foldList.value.findIndex(i => i.id === item.id)
  foldList.value.splice(index + 1, foldList.value.length - index - 1)
  form.value.dictionaryName = ''
  getAssetsList()
  form.value.dictionaryName = foldList.value[foldList.value.length - 1].name
}

const handleClose = () => {
  emit('update:dialogVisible', false)
  form.value.dictionaryName = ''
  form.value.dictionaryId = ''
  parentId.value = null
  foldList.value = [
    {
      id: null,
      name: '全部文件'
    }
  ]
}

const handleConfirm = () => {
  formRef.value.validate(async (valid) => {
    if (!valid) return
    try {
      if (props.msgPathList.length >= 2) {
        for (const item of props.msgPathList) {
          const res = await tenantMaterialCollectFromMsgApi({
            typeName: props.msgType,
            msgPath: item.path,
            parentId: form.value.dictionaryId,
            owner: props.owner === 2 ? null : 1
          })
          if (res.status !== 0) {
            ElMessage.error(`收藏失败：${item.path}`)
            return
          }
        }
      } else {
        const res = await tenantMaterialCollectFromMsgApi({
          typeName: props.msgType,
          msgPath: props.msgPathList.map(item => item.path),
          parentId: form.value.dictionaryId,
          owner: props.owner === 2 ? null : 1
        })
        if (res.status !== 0) {
          ElMessage.error('收藏失败')
          return
        }
      }
      handleClose()
      ElMessage.success('收藏成功')
    } catch (e) {
      console.error(e)
    }
  })
}
</script>

<template>
  <CustomDialog
      :model-value="dialogVisible"
      show-success-footer
      title="选择文件夹"
      width="30%"
      show-close-btn-color
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <el-form ref="formRef" :model="form" :rules="rules" class="p-4">
      <el-form-item label="搜索目录：" prop="dictionaryId">
        <el-input ref="inputRef" v-model="form.dictionaryName" class="w-full" @blur="handleBlur" @input="handleInputChange"/>
      </el-form-item>
      <div class="flex flex-col w-full">
        <div class="flex">
          <div class="pb-3 pl-2 flex flex-1">
            <template v-if="foldList && foldList.length > 0">
              <div v-for="(item,index) in foldList" class="flex items-center">
                <div v-if="index !== foldList.length - 1" class="text-[#999]" @click="handleBreadcrumbClick(item)">
                  <span class="cursor-pointer text-xs">{{ item.name }}</span>
                  <span class="text-[#999] mx-1 text-xs">&gt;</span>
                </div>
                <div v-else>
                  <span class="text-xs mr-1">{{ item.name }}</span>
                </div>
              </div>
            </template>
          </div>
        </div>
        <el-scrollbar :max-height="320">
          <div v-if="assetsList.length > 0" class="grid grid-cols-4 gap-4 pb-4">
            <div v-for="item in assetsList"
                 :key="item.id"
                 :class="['duration-200','cursor-pointer','hover:shadow-md','hover:bg-gray-100','rounded-md',parentId === item.id ? 'bg-gray-100': '']"
                 @click="handleFoldClick(item)"
                 @dblclick="handleFoldDbClick(item)"
            >
              <el-image :src="foldImage" style="width: 100%; height: 80px;">
                <template #error>
                  <div class="w-full h-full flex items-center justify-center">
                    <el-icon :size="50">
                      <icon-picture/>
                    </el-icon>
                  </div>
                </template>
              </el-image>
              <div class="text-center">
                <div class="w-full truncate pb-2">{{ item.name || '文件夹' }}</div>
              </div>
            </div>
          </div>
          <div v-else class="flex justify-center w-full">
            <el-empty :image-size="100" description="暂无数据"/>
          </div>
        </el-scrollbar>
      </div>
    </el-form>
  </CustomDialog>
</template>