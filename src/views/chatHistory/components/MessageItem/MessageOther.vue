<template>
  <div :class="['flex', `${ item.otherContent?.revoke === 1 ? 'justify-center' : 'justify-start' }`, 'mb-3']">
    <div class="flex items-start">
      <!--头像-->
      <div v-if="item.otherContent?.revoke !== 1" class="mx-2">
        <el-image
            class="w-10 h-10 rounded-full"
            :src="staticFileUrl + `${rowData ? rowData?.avatar : chatRecordStore.conversationInfo?.avatar}`"
            :preview-src-list="[staticFileUrl + `${rowData ? rowData?.avatar : chatRecordStore.conversationInfo?.avatar}`]"
            hide-on-click-modal
            :alt="`${rowData ? rowData?.avatar : chatRecordStore.conversationInfo?.avatar}`"
        >
          <template #error>
            <div class="image-slot">
              <img alt="" class="w-10 h-10 rounded-full" src="@/assets/images/avatar.png"/>
            </div>
          </template>
        </el-image>
      </div>

      <!--内容区域-->
      <div class="flex flex-col">
        <!--时间-->
        <div v-if="item.otherContent?.revoke !== 1" class="flex mb-1 text-xs">
          <div v-if="item.groupMemberNickName" class="mr-2">{{ item.groupMemberDisplayName || item.groupMemberNickName }}</div>
          <div v-else class="mr-2">
            {{
              rowData
                  ? rowData?.customerNickname
                  : chatRecordStore.conversationInfo?.remarkName || chatRecordStore.conversationInfo?.nickName
            }}
          </div>
          <div class="">
            {{ displayTime(item.createTime) }}
          </div>
          <div class="text-gray-400 ml-2" v-if="(tenantAccountStore.userInfo?.id !== item.readerId) && item.readerName">{{ item.readerName }}</div>
          <div v-if="item.isRead" class="text-gray-400 ml-2">已读</div>
        </div>

        <!--文本类型-->
        <template v-if="item.msgType ==='text'">
          <template v-if="item.otherContent?.revoke !== 1">
            <div class="flex flex-col">
              <div class="flex">
                <div class="p-2 border rounded max-w-96">
                  <MessageTextRenderer :nodes="textContentNodes"/>
                </div>
              </div>

              <!--翻译-->
              <div v-if="item.lastTranslation" class="flex items-center mt-1 max-w-96 break-all">
                <div class="p-2 text-xs text-gray-500 bg-[#e9e9e9] w-fit rounded">翻译：{{ item.lastTranslation }}</div>
              </div>
            </div>
          </template>
          <!-- 好友撤回 -->
          <template v-else-if="item.otherContent?.revoke === 1">
            <div class="flex text-xs text-gray-400 mb-2">
              <div class="w-full text-center">对方撤回一条消息</div>
            </div>
          </template>
        </template>

        <!--图片类型-->
        <template v-else-if="item.msgType === 'attachment' && item.otherContent[0]?.type === 'image'">
          <template v-if="item.otherContent?.revoke !== 1">
            <div class="flex">
              <div v-if="item.otherContent.length > 1" class="border rounded">
                <div class="px-2 pt-2 text-sm text-[#999999]">共 {{ item.otherContent.length }} 张图片</div>
                <div :class="`p-2 grid ${item.otherContent.length >=3 ? 'grid-cols-3' : 'grid-cols-2'} gap-2`">
                  <el-image
                      v-for="(img, idx) in item.otherContent.slice(0, 3)"
                      :key="idx"
                      style="width: 100px; height: 100px"
                      :src="staticFileUrl+img.path"
                      :preview-src-list="item.otherContent.map(i => staticFileUrl+i.path)"
                      show-progress
                      :initial-index="idx"
                      fit="cover"
                      hide-on-click-modal
                  />
                </div>
              </div>
              <div v-else class="flex">
                <el-image
                    v-for="(image,idx) in item.otherContent"
                    :key="idx"
                    :preview-src-list="[staticFileUrl + image.path]"
                    :src="`${staticFileUrl}${image.path}`"
                    class="cursor-pointer"
                    hide-on-click-modal
                    style="width: 100px;max-height: 200px;"
                    fit="cover"
                >
                  <template #error>
                    <div class="relative flex justify-center">
                      <div class="relative static-code" @click="emit('reloadImage', item)">
                        <el-icon size="50" class="py-14">
                          <Picture/>
                        </el-icon>
                        <div class="absolute top-1/2 right-1/2 translate-x-1/2 -translate-y-1/2">
                          <el-icon :class="imageId === item.id ? 'is-loading' : ''" color="#FFFFFF" size="44">
                            <RefreshRight/>
                          </el-icon>
                        </div>
                      </div>
                    </div>
                  </template>
                </el-image>
              </div>
            </div>
          </template>
          <!-- 好友撤回 -->
          <template v-else-if="item.otherContent?.revoke === 1">
            <div class="flex text-xs text-gray-400 mb-2">
              <div class="w-full text-center">对方撤回一条消息</div>
            </div>
          </template>
        </template>

        <!--语音类型-->
        <template v-else-if="item.msgType === 'attachment' && item.otherContent[0]?.type === 'audio'">
          <template v-if="item.otherContent?.revoke !== 1">
            <div class="flex flex-col">
              <div class="flex">
                <template v-if="item.otherContent[0]?.path">
                  <div class="flex items-center space-x-2 border rounded max-w-[300px]">
                    <!-- 播放/暂停按钮 -->
                    <button @click="emit('toggleAudio', item)" class="w-6 h-6 flex-shrink-0">
                      <svg-icon
                          :icon-class="playingId === item.id ? 'pause' : 'play'"
                          size="20"
                      />
                    </button>
                    <!-- 语音条波形 -->
                    <div class="flex items-center h-8 overflow-hidden">
                        <span
                            v-for="(h, idx) in getAudioData(item)?.bars"
                            :key="idx"
                            class="mx-0.5 voice-bar"
                            :class="{ 'voice-bar--playing': playingId === item.id }"
                            :style="getVoiceBarStyle(h, idx)"
                        />
                    </div>
                    <!-- 总时长 -->
                    <div class="text-xs text-gray-500 w-12 text-center">
                      {{ formatTime(remainingMap[item.id] || getAudioData(item)?.duration) }}
                    </div>
                  </div>

                </template>
                <template v-else>
                  <div class="relative w-[150px] flex justify-center cursor-pointer" @click="emit('reloadAudio', item)">
                    <div class="relative static-code">
                      <el-icon size="80" class="py-14">
                        <Microphone/>
                      </el-icon>

                      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                        <el-icon :class="audioId === item.id ? 'is-loading' : ''" color="#FFFFFF" size="44">
                          <RefreshRight/>
                        </el-icon>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </template>
          <!-- 好友撤回 -->
          <template v-else-if="item.otherContent?.revoke === 1">
            <div class="flex text-xs text-gray-400 mb-2">
              <div class="w-full text-center">对方撤回一条消息</div>
            </div>
          </template>
        </template>

        <!--视频类型-->
        <template v-else-if="item.msgType === 'attachment' && item.otherContent[0]?.type === 'video'">
          <template v-if="item.otherContent?.revoke !== 1">
            <div class="flex flex-col">
              <div class="flex">
                <div v-if="item.otherContent[0]?.path" class="relative cursor-pointer" @click="emit('preview', item)">
                  <video
                      :src="`${staticFileUrl}${item.otherContent[0]?.path}`"
                      class="rounded-lg"
                      disablepictureinpicture
                      style="width: 150px; height: auto; object-fit: fill"
                      @contextmenu.prevent
                  />
                  <div class="absolute top-1/2 right-1/2 translate-x-1/2 -translate-y-1/2">
                    <svg-icon color="#fff" icon-class="playCircle" size="44"/>
                  </div>
                </div>
                <div v-else class="">
                  <!--有缩略图-->
                  <div v-if="item.otherContent?.videoThumbUrl" class="relative w-[150px] h-auto cursor-pointer" @click="emit('reloadVideo', item)">
                    <img :src="`${staticFileUrl}${item.otherContent.videoThumbUrl}`" alt=""/>
                    <div class="absolute top-1/2 right-1/2 translate-x-1/2 -translate-y-1/2">
                      <el-icon :class="videoId === item.id ? 'is-loading' : ''" color="#FFFFFF" size="44">
                        <RefreshRight/>
                      </el-icon>
                    </div>
                  </div>
                  <!--没有缩略图-->
                  <div v-else class="relative w-[150px] flex justify-center cursor-pointer" @click="emit('reloadVideo', item)">
                    <div class="relative static-code">
                      <el-icon size="80" class="py-14">
                        <VideoCamera/>
                      </el-icon>

                      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                        <el-icon :class="videoId === item.id ? 'is-loading' : ''" color="#FFFFFF" size="44">
                          <RefreshRight/>
                        </el-icon>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>
          <!-- 好友撤回 -->
          <template v-else-if="item.otherContent?.revoke === 1">
            <div class="flex text-xs text-gray-400 mb-2">
              <div class="w-full text-center">对方撤回一条消息</div>
            </div>
          </template>
        </template>

        <!--文件类型-->
        <template v-else-if="item.msgType === 'attachment' && item.otherContent[0]?.type === 'file'">
          <template v-if="item.otherContent?.revoke !== 1">
            <div class="flex flex-col">
              <div class="flex">
                <template v-if="item.otherContent[0]?.path">
                  <div v-if="item.otherContent" class="flex items-center justify-end p-2 border cursor-pointer rounded-lg" @click="emit('download', item.otherContent[0]?.type,item.otherContent[0]?.name,item.otherContent[0]?.path)">
                    <el-image :src="getFileIcon(item.otherContent[0]?.name)" class="" style="width: 44px;"/>
                    <div class="ml-1">
                      <div class="w-40 mb-1 break-all line-clamp-2 text-xs text-gray-500">{{ item.otherContent[0]?.name }}</div>
                      <div class="text-xs text-gray-500">{{ formatFileSize(item.otherContent[0]?.fileSize) }}</div>
                    </div>
                  </div>
                </template>
                <template v-else>
                  <div class="relative w-[150px] flex justify-center cursor-pointer" @click="emit('reloadFile', item)">
                    <div class="relative static-code">
                      <el-icon size="80" class="py-14">
                        <Document/>
                      </el-icon>

                      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                        <el-icon :class="fileId === item.id ? 'is-loading' : ''" color="#FFFFFF" size="44">
                          <RefreshRight/>
                        </el-icon>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </template>
          <!-- 好友撤回 -->
          <template v-else-if="item.otherContent?.revoke === 1">
            <div class="flex text-xs text-gray-400 mb-2">
              <div class="w-full text-center">对方撤回一条消息</div>
            </div>
          </template>
        </template>

        <!--引用类型-->
        <template v-if="item.msgType ==='refermsg'">
          <template v-if="item.otherContent?.revoke !== 1">
            <div class="flex flex-col">
              <div class="flex">
                <div class="p-2 border rounded max-w-96">
                  <MessageTextRenderer :nodes="referContentNodes"/>
                </div>
              </div>

              <!--文字引用-->
              <div v-if="item.otherContent?.msgType === 'text'" class="max-w-96 truncate text-xs bg-[#efefef] p-2 mt-1 rounded text-gray-500 w-fit">
                <span>{{ item.otherContent?.nickName }}：</span>
                <span>{{ item.otherContent?.content }}</span>
              </div>
              <!--图片引用-->
              <div v-if="item.otherContent?.msgType === 'attachment' && item.otherContent?.otherContent[0]?.type === 'image'" class="flex items-stretch p-2 max-w-96 text-xs bg-[#efefef] mt-1 rounded text-gray-500 w-fit">
                <div>{{ item.otherContent?.nickName }}：</div>
                <div :class="['grid gap-2', item.otherContent?.otherContent.length >= 3 ? 'grid-cols-3' : item.otherContent?.otherContent.length === 2 ? 'grid-cols-2' : 'grid-cols-1']">
                  <el-image
                      v-for="(img, idx) in item.otherContent?.otherContent.slice(0, 3)"
                      :key="idx"
                      style="width: 30px; height: 30px"
                      :src="staticFileUrl+img.path"
                      :preview-src-list="item.otherContent?.otherContent.map(i => staticFileUrl+i.path)"
                      show-progress
                      :initial-index="idx"
                      fit="cover"
                      hide-on-click-modal
                  />
                </div>
              </div>
              <!--文件引用-->
              <div v-if="item.otherContent?.msgType === 'attachment' && item.otherContent?.otherContent[0]?.type === 'file'" class="max-w-96 line-clamp-2 text-xs bg-[#efefef] p-2 mt-1 rounded text-gray-500 w-fit">
                <span>{{ item.otherContent.nickName }}：</span>
                <span class="cursor-pointer break-all" @click="emit('download', item.otherContent?.otherContent[0]?.type,item.otherContent?.otherContent[0]?.name,item.otherContent?.otherContent[0]?.path)">{{ item.otherContent?.otherContent[0]?.name }}</span>
              </div>
              <!--视频引用-->
              <div v-if="item.otherContent?.msgType === 'attachment' && item.otherContent?.otherContent[0]?.type === 'video'" class="flex items-center max-w-96 line-clamp-2 text-xs bg-[#efefef] p-2 mt-1 rounded text-gray-500 w-fit">
                <span>{{ item.otherContent.nickName }}：</span>
                <div class="relative cursor-pointer" @click="emit('preview', item)">
                  <video :src="`${staticFileUrl}${item.otherContent?.otherContent[0]?.path}`"
                         disablepictureinpicture
                         style="width: 30px; height: auto; object-fit: fill"
                         @contextmenu.prevent
                  />
                  <div class="absolute top-1/2 right-1/2 translate-x-1/2 -translate-y-1/2">
                    <svg-icon color="#fff" icon-class="playCircle" size="10"/>
                  </div>
                </div>
              </div>

              <!--语音引用-->
              <div v-if="item.otherContent?.msgType === 'attachment' && item.otherContent?.otherContent[0]?.type === 'audio'" class="flex max-w-96 line-clamp-2 text-xs bg-[#efefef] p-2 mt-1 rounded text-gray-500 w-fit">
                <span>{{ item.otherContent.nickName }}：</span>
                <div class="flex items-center space-x-2 border border-[#c5c8cd] rounded max-w-[300px]">
                  <!-- 播放/暂停按钮 -->
                  <button @click="emit('toggleAudio', item)" class="w-6 h-6 flex-shrink-0">
                    <svg-icon
                        :icon-class="playingId === item.id ? 'pause' : 'play'"
                        size="20"
                    />
                  </button>
                  <!-- 语音条波形 -->
                  <div class="flex items-center h-8 overflow-hidden">
                        <span
                            v-for="(h, idx) in getAudioData(item)?.bars"
                            :key="idx"
                            class="mx-0.5 voice-bar"
                            :class="{ 'voice-bar--playing': playingId === item.id }"
                            :style="getVoiceBarStyle(h, idx)"
                        />
                  </div>
                  <!-- 总时长 -->
                  <div class="text-xs text-gray-500 w-12 text-center">
                    {{ formatTime(remainingMap[item.id] || getAudioData(item)?.duration) }}
                  </div>
                </div>
              </div>
              <!--二次引用-->
              <div v-if="item.otherContent && item.otherContent.msgType === 'refermsg'" class="flex items-stretch p-2 max-w-96 text-xs bg-[#efefef] mt-1 rounded text-gray-500 w-fit">
                <span>{{ item.otherContent.nickName }}：</span>
                <span>{{ item.otherContent.content }}</span>
              </div>
              <!--翻译-->
              <div v-if="item.lastTranslation" class="flex items-center mt-1 max-w-96">
                <div class="p-2 text-xs text-gray-500 bg-[#e9e9e9] w-fit rounded">翻译：{{ item.lastTranslation }}</div>
              </div>
            </div>
          </template>
          <!-- 好友撤回 -->
          <template v-else-if="item.otherContent?.revoke === 1">
            <div class="flex text-xs text-gray-400 mb-2">
              <div class="w-full text-center">对方撤回一条消息</div>
            </div>
          </template>
        </template>

        <!--处理content为null并且otherContent为null的情况-->
        <template v-else-if="item.msgType === 'attachment' && !item.content && item.otherContent.length === 0">
          <template v-if="item.otherContent?.revoke !== 1">
            <div class="flex flex-col">
              <div class="flex">
                <div class="p-2 border rounded max-w-96">
                  <span>暂不支持此消息类型，请到官方应用程序查看</span>
                </div>
              </div>
            </div>
          </template>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import {useChatRecordStore} from "@/store/modules/useChatRecordStore.js";
import {staticFileUrl} from "@/utils/config.js";
import {formatFileSize, getFileIcon} from "@/utils/tools.js";
import {buildMessageRenderNodes, getVoiceBarStyle} from "@/views/home/hooks/useMessageUtils.js";
import {Document, Microphone, Picture, RefreshRight, VideoCamera} from "@element-plus/icons-vue";
import MessageTextRenderer from "@/views/home/components/ChatComponents/MessageTextRenderer.vue";
import dayjs from "dayjs";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  rowData: {
    type: Object,
    default: null
  },
  playingId: {
    type: [String, Number],
    default: null
  },
  remainingMap: {
    type: Object,
    default: () => ({})
  },
  videoId: [String, Number],
  fileId: [String, Number],
  audioId: [String, Number],
  imageId: [String, Number],
})

const emit = defineEmits(['preview', 'toggleAudio', 'download', 'reloadImage', 'reloadAudio', 'reloadVideo', 'reloadFile'])

const tenantAccountStore = useTenantAccountStore()
const chatRecordStore = useChatRecordStore()
const textContentNodes = computed(() => buildMessageRenderNodes(props.item.content))
const referContentNodes = computed(() => buildMessageRenderNodes(props.item.content))

const getAudioData = (item) => {
  if (!item) return null

  return item.msgType === 'refermsg'
      ? item.otherContent?.otherContent?.[0] || null
      : item.otherContent?.[0] || null
}

// 格式化时长 mm:ss
const formatTime = (ms) => {
  if (typeof ms !== 'number' || isNaN(ms) || ms < 0) {
    return '00:00'
  }
  return dayjs().startOf('day').add(ms, 'millisecond').format('mm:ss');
}

const displayTime = (time) => {
  return dayjs(time).isSame(dayjs(), 'day') ? time.split(' ')[1] : time;
}

</script>

<style scoped lang="scss">
.static-code {
  width: 100%;
  display: flex;
  justify-content: center;
}

.static-code::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.8);
  z-index: 1;
}

.static-code::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
  pointer-events: none;
  background-image: repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(0, 0, 0, 0.3) 3px, rgba(0, 0, 0, 0.3) 5px);
}

.voice-bar {
  display: inline-block;
  border-radius: 999px;
  transform-origin: center center;
  will-change: transform, opacity;
}

.voice-bar--playing {
  animation-name: voiceWave;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}

@keyframes voiceWave {
  0% {
    transform: scaleY(0.7);
    opacity: 0.75;
  }
  25% {
    transform: scaleY(1.35);
    opacity: 1;
  }
  50% {
    transform: scaleY(0.85);
    opacity: 0.85;
  }
  75% {
    transform: scaleY(1.2);
    opacity: 1;
  }
  100% {
    transform: scaleY(0.7);
    opacity: 0.75;
  }
}
</style>


