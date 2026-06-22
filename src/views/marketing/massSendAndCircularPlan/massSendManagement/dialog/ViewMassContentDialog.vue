<script setup>
import {staticFileUrl} from "@/utils/config.js";
import {getFileIcon, getTextAfterUnderscore} from "@/utils/tools.js";

const props = defineProps({
  viewMassContentVisible: Boolean,
  detailInfo: {
    type: Object,
    default: null,
  }
})
const emit = defineEmits(['update:viewMassContentVisible'])

const contentList = ref([])
watch(() => props.viewMassContentVisible, (newVal) => {
  if (newVal) {
    contentList.value = props.detailInfo.contentList.map(item => {
      return {
        name: getTextAfterUnderscore(item.contentText),
        ...item
      }
    })
  }
})

const handleClose = () => {
  emit('update:viewMassContentVisible', false)
}
</script>

<template>
  <CustomDialog
      :model-value="viewMassContentVisible"
      :show-footer="false"
      title="群发内容"
      width="40%"
      @close="handleClose"
      destroy-on-close
  >
    <div class="p-4">
      <el-form :model="detailInfo" label-width="130px" label-position="right">
        <!--消息模板类型-->
        <el-form-item label="消息模板类型：" prop="messageTag">
          <div class="flex flex-col w-full">
            <div class="flex items-center w-full">
              <div>
                <el-text v-if="detailInfo.sendMsgType === 0" type="info">24小时内活跃</el-text>
                <el-text v-else-if="detailInfo.sendMsgType === 1" type="info">最近沟通时间超出24小时</el-text>
              </div>

              <div class="flex items-center ml-6">
                <el-text>自动翻译：</el-text>
                <el-text v-if="detailInfo.isTranslate === 1" type="info">是</el-text>
                <el-text v-else-if="detailInfo.isTranslate === 0" type="info">否（原文发送）</el-text>
              </div>
            </div>
          </div>
        </el-form-item>

        <!--发送内容-->
        <el-form-item label="发送内容：" prop="contentList">
          <div class="flex flex-col w-full">
            <div class="mb-2" v-for="(item,index) in contentList" :key="index">
              <!--文本-->
              <template v-if="item.contentType === 'text'">
                <div class="flex items-end">
                  <div class="w-full h-full">
                    <el-input
                        v-model="item.contentText"
                        :maxlength="800"
                        :rows="5"
                        resize="none"
                        show-word-limit
                        disabled
                        type="textarea"
                    />
                  </div>
                </div>
              </template>
              <!--图片-->
              <template v-if="item.contentType === 'image'">
                <div class="flex items-end">
                  <div class="">
                    <el-image :src="staticFileUrl + item.contentText" class="w-20" fit="fill">
                      <template #error>
                        <div class="w-12 h-12 rounded-full bg-zinc-300"></div>
                      </template>
                    </el-image>
                  </div>
                </div>
              </template>
              <!--视频-->
              <template v-if="item.contentType === 'video'">
                <div class="flex items-end">
                  <div class="">
                    <video controls :src="staticFileUrl + item.contentText" class="w-40 object-fill" @contextmenu.prevent/>
                  </div>
                </div>
              </template>
              <!--文件-->
              <template v-if="item.contentType === 'file'">
                <div class="flex items-end">
                  <div class="flex items-center">
                    <el-image :src="getFileIcon(item.name)" style="width: 44px;"/>
                    <div class="ml-1">
                      <div class="mb-1 break-all line-clamp-1 text-xs text-gray-500">
                        {{ item.name }}
                      </div>
                    </div>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </el-form-item>
      </el-form>
    </div>
  </CustomDialog>
</template>

<style scoped lang="scss">

</style>
