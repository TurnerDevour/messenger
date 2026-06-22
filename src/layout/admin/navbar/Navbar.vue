<script setup>
import {ArrowDown, Bell, Expand, Fold, Loading, Service} from "@element-plus/icons-vue";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useNavStore} from '@/store/modules/useNavStore.js'
import UpdatePasswordVisible from "@/layout/admin/dialog/UpdatePasswordVisible.vue";
import BreadCrumb from '../breadcrumb/Breadcrumb.vue'
import {ElMessage} from "element-plus";
import {useRouter} from "vue-router"
import {getSiteMessagesPage, setRead} from "@/api/siteMessage.js";

const router = useRouter()
const navStore = useNavStore()

const tenantAccountStore = useTenantAccountStore()
const {userInfo} = tenantAccountStore

const updatePwdVisible = ref(false)
const handleCommand = (command) => {
  if (command === 'logout') {
    tenantAccountStore.logout()
  } else if (command === 'updatePwd') {
    updatePwdVisible.value = true
  }
}

const handleBackServiceDesk = async () => {
  if (tenantAccountStore.userInfo?.permCs === 1) {
    navStore.tabIndex = 0
    await router.push('/home')
  } else {
    ElMessage.error("当前没有权限进入客服台")
  }
}

// 获取站内信列表
const pages = ref(0) // 总页数
const pageNum = ref(1)
const pageSize = ref(10)
const isLoading = ref(false)
const isLoadingMore = ref(false)
const messageList = ref([])
const getMessageList = async (append = false) => {
  if (append) {
    if (isLoadingMore.value) return
    isLoadingMore.value = true
  } else {
    if (isLoading.value) return
    isLoading.value = true
  }

  try {
    const res = await getSiteMessagesPage({
      current: pageNum.value,
      size: pageSize.value
    })

    pages.value = res.data.pages || 0;

    if (res.status === 0) {
      if (append) {
        messageList.value = messageList.value.concat(res.data.records)
      } else {
        messageList.value = res.data.records
      }
      pageNum.value++

      console.log(messageList.value)
    }
  } catch (e) {
    if (!append) {
      messageList.value = []
    }
    console.log(e)
  } finally {
    isLoading.value = false
    isLoadingMore.value = false
  }
}
const loadMore = async (direction) => {
  console.log(direction)
  if (
      direction === 'bottom' &&
      pageNum.value <= pages.value &&
      !isLoadingMore.value &&
      !isLoading.value
  ) {
    await getMessageList(true)
  }
}

// 自动已读
const autoRead = ref(false)
// 全部标记已读
const handleAllMarkRead = () => {

}
// 标记单个已读
const handleMarkRead = async (id) => {
  try {
    const res = await setRead({id: id})
    if (res.status === 0) {
      ElMessage.success("已将当前信息标记为已读。")
    }
  } catch (e) {
    console.log(e)
  }
}

// 显示站内信popover
const handleShowSiteMessage = () => {
  pageNum.value = 1
  getMessageList()
}
</script>

<template>
  <div class="">
    <div class="navbar-container">
      <div class="flex items-center">
        <!--<el-icon :size="20" class="cursor-pointer" @click="tenantAccountStore.toggleCollapse()">-->
        <!--  <component :is="tenantAccountStore.isCollapsed ? Fold : Expand"/>-->
        <!--</el-icon>-->
      </div>

      <div class="flex items-center">
        <!--<el-dropdown @command="handleCommand">
          <div class="el-dropdown-link mr-5">
            <svg-icon icon-class="translate" color="#424242" size="20px"/>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <div class="flex flex-col items-stretch">
                <el-dropdown-item @click="handleSwitchLocal">{{ localeText }}</el-dropdown-item>
              </div>
            </el-dropdown-menu>
          </template>
        </el-dropdown>-->

        <!--进入客服台页面 v-if="tenantAccountStore.userInfo?.permCs === 1"-->
        <el-tooltip
            effect="dark"
            content="进入客服台"
            placement="left"
        >
          <el-icon :size="20" class="mr-5 cursor-pointer" @click="handleBackServiceDesk">
            <Service/>
          </el-icon>
        </el-tooltip>
        <!--站内信通知-->
        <el-popover
            disabled
            :width="300"
            trigger="hover"
            popper-style="box-shadow: rgb(14 18 22 / 35%) 0px 10px 38px -10px, rgb(14 18 22 / 20%) 0px 10px 20px -15px;"
            @show="handleShowSiteMessage"
        >
          <template #reference>
            <!--<el-icon :size="20" class="mr-5 cursor-pointer">
              <Bell/>
            </el-icon>-->
          </template>

          <template #default>
            <div class="flex flex-col">
              <div class="flex flex-col">
                <div>系统消息通知</div>
                <div class="border-b mt-2 mb-4"></div>
              </div>

              <div class="flex flex-col w-full">
                <template v-if="messageList.length > 0">
                  <div v-loading="isLoading">
                    <el-scrollbar :max-height="500" @end-reached="loadMore">
                      <div class="flex items-start mb-5 w-full" v-for="item in messageList" :key="item.id">
                        <div class="flex-shrink-0 mr-2 w-2 h-2 rounded-full bg-red-700 mt-1"></div>
                        <div class="flex flex-col w-full">
                          <div class="text-xs">账号失效提醒</div>
                          <div class="text-xs text-gray-500 my-2 text-justify">{{ item.messageContent }}</div>
                          <div class="flex items-center">
                            <div class="text-xs text-gray-400 flex-1">{{ item.messageTime }}</div>
                            <div v-if="item.isRead === 0" class="text-xs text-primary cursor-pointer" @click="handleMarkRead">标记为已读</div>
                          </div>
                        </div>
                      </div>

                      <div v-if="isLoadingMore" class="text-center text-xs mt-1 text-gray-500">
                        <el-icon class="is-loading" size="18" color="#909399">
                          <Loading/>
                        </el-icon>
                      </div>

                      <div v-else-if="pageNum > pages" class="text-center py-2 text-xs text-gray-500">
                        没有更多数据了
                      </div>
                    </el-scrollbar>
                  </div>
                </template>
                <template v-else>
                  <div v-if="isLoading" class="flex justify-center py-6 text-sm text-gray-500">
                    <el-icon class="is-loading" size="18" color="#909399">
                      <Loading/>
                    </el-icon>
                  </div>
                  <el-empty v-else description="暂无数据" :image-size="100"/>
                </template>

                <div class="flex items-center mt-3">
                  <div class="flex-1">
                    <el-text size="small" type="info">自动已读：</el-text>
                    <el-switch
                        size="small"
                        v-model="autoRead"
                        class="ml-2"
                        style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
                    />
                  </div>

                  <el-button size="small" color="#5861FE" @click="handleAllMarkRead">全部标记已读</el-button>
                </div>
              </div>
            </div>
          </template>
        </el-popover>

        <div class="flex items-center ">
          <div class="flex items-center mr-2">
            <svg-icon color="#424242" icon-class="avatar" size="20px"/>
          </div>
          <el-dropdown @command="handleCommand">
            <div class="el-dropdown-link">
              <span>{{ userInfo?.employeeName }}</span>
              <el-icon>
                <arrow-down/>
              </el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <div class="flex flex-col items-stretch">
                  <el-dropdown-item>用户账号：{{ userInfo?.accountName }}</el-dropdown-item>
                  <el-dropdown-item>用户姓名：{{ userInfo?.employeeName }}[{{ userInfo.roleName }}]</el-dropdown-item>
                  <div class="flex items-center">
                    <el-dropdown-item :disabled="tenantAccountStore.userInfo?.permSetpwd === 0" command="updatePwd" divided>修改密码</el-dropdown-item>
                    <span class="mx-2 text-stone-300"> | </span>
                    <el-dropdown-item command="logout">退出登录</el-dropdown-item>
                  </div>
                </div>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </div>


    <BreadCrumb/>

    <UpdatePasswordVisible
        :show-update-pwd-dialog="updatePwdVisible"
        @update:showUpdatePwdDialog="updatePwdVisible = $event"
    />
  </div>
</template>

<style lang="scss" scoped>
.navbar-container {
  padding: 0 20px;
  height: 40px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
