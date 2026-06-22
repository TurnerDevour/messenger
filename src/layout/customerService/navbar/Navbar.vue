<script setup>
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {ArrowDown, InfoFilled} from "@element-plus/icons-vue";
import {ElMessage} from 'element-plus'
import {useRouter} from "vue-router";
import {useNavStore} from "@/store/modules/useNavStore.js";
import {addOrUpdateSubAccountApi} from "@/api/tenantAccount.js";
import {useSpecialUserMode} from "@/hooks/useSpecialUserMode.js";
import UpdatePasswordVisible from "@/views/customerServiceManagement/dialog/UpdatePasswordVisible.vue";
import {hasRoutePermission} from "@/utils/routePermission.js";

const router = useRouter()
const navStore = useNavStore()
const tenantAccountStore = useTenantAccountStore()
const isSpecialUserMode = useSpecialUserMode(tenantAccountStore)
const roleId = tenantAccountStore?.userInfo?.roleId
const navList = computed(() => {
  return filterRoutes.value.map(route => ({
    name: isSpecialUserMode.value ? route.meta.titleEn : route.meta.title,
    path: route.path,
    icon: route.meta.icon
  }));
})
const filterRoutes = computed(() => {
  const currentRoleId = tenantAccountStore.userInfo?.roleId
  return router.options.routes
      .filter(route => route.children)
      .flatMap(route => route.children)
      .filter(child => {
        if (child.meta && child.meta.level === 1 && child.meta.showMenu && child.meta.roles.includes(currentRoleId)) {
          return hasRoutePermission(child, tenantAccountStore.userInfo)
        }
        return false
      })
})

const updatePwdVisible = ref(false)
const handleCommand = (command) => {
  if (command === 'logout') {
    tenantAccountStore.logout()
  } else if (command === 'updatePwd') {
    updatePwdVisible.value = true
  }
}


const innerCommand = async (command) => {
  const statusMap = {
    offline: {workStatus: 1, message: '状态已更改为在线状态', notify: ElMessage.success},
    online: {workStatus: 0, message: '状态已更改为离线状态', notify: ElMessage.info}
  };

  if (!statusMap[command]) return;

  const {workStatus, message, notify} = statusMap[command];

  try {
    const res = await addOrUpdateSubAccountApi({id: tenantAccountStore?.userInfo?.id, workStatus});
    if (res?.status === 0) notify(message);
    await tenantAccountStore.getUserInfoStorage();
  } catch (e) {
    ElMessage.error('状态更改失败，请稍后重试！！！');
    console.log(e);
  }
}


</script>

<template>
  <div class="navbar-container">
    <div class="flex items-center">
      <img alt="" class="w-[33px] h-[33px]" src="@/assets/images/logo.webp"/>
      <h1 class="ml-3 font-bold text-[#424242]">Messenger客服台</h1>
    </div>

    <div class="flex items-center flex-1 ml-14">
      <router-link
          v-for="(nav,index) in navList"
          :key="nav.path"
          :active-class="navStore.getActiveClass(index)"
          :to="nav.path"
          class="navbar-item flex items-center text-[#AAAAAA] px-8"
          @click="navStore.handleTarget(index)"
      >
        <svg-icon
            :icon-class="nav.icon"
            color="currentColor"
            size="26px"
        />
        <span class="text-sm">{{ nav.name }}</span>
      </router-link>
    </div>

    <div class="flex items-center">
      <router-link v-if="roleId !== 3" class="text-primary" to="/admin">
        <span class="text-sm text-primary">返回后台</span>
      </router-link>

      <div class="flex items-center ml-14 rounded-full bg-gray-100 p-2">
        <div class="flex items-center mr-2">
          <svg-icon color="#424242" icon-class="avatar" size="20px"/>
        </div>
        <el-dropdown role="tree" :hide-on-click="false" trigger="click" @command="handleCommand">
          <div class="el-dropdown-link">
            <span>{{ tenantAccountStore?.userInfo?.employeeName }}</span>
            <el-link underline="never" class="mx-1" type="info" v-if="tenantAccountStore?.userInfo?.workStatus === 0" size="small">[离线]</el-link>
            <el-link underline="never" class="mx-1" type="success" v-else-if="tenantAccountStore?.userInfo?.workStatus === 1" size="small">[在线]</el-link>
            <el-icon color="#2C2C2C">
              <arrow-down/>
            </el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item>用户账号：{{ tenantAccountStore?.userInfo?.accountName }}</el-dropdown-item>
              <el-dropdown-item>用户姓名：{{ tenantAccountStore?.userInfo?.employeeName }}</el-dropdown-item>
              <el-dropdown-item>
                <div @click.stop>
                  <el-dropdown trigger="click" placement="bottom" :teleported="true" @command="innerCommand">
                    <div class="flex items-center">
                      <el-tooltip
                          class="box-item"
                          effect="dark"
                          content="提示：当值班状态为离线时，将不会自动接收分配过来的会话。"
                          placement="top"
                      >
                        <el-icon class="mr-1" size="14" color="#999999">
                          <InfoFilled/>
                        </el-icon>
                      </el-tooltip>
                      <span>状态：</span>
                      <el-link type="info" underline="never" v-if="tenantAccountStore?.userInfo?.workStatus === 0">
                        <div class="w-2 h-2 rounded-full bg-[#AAAAAA]"></div>
                        <span class="text-xs ml-2">离线</span>
                      </el-link>
                      <el-link type="success" underline="never" v-else-if="tenantAccountStore?.userInfo?.workStatus === 1">
                        <div class="w-2 h-2 rounded-full bg-[#70B603]"></div>
                        <span class="text-xs ml-2">在线</span>
                      </el-link>
                      <el-icon class="ml-1" size="12" color="#424242">
                        <arrow-down/>
                      </el-icon>
                    </div>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item v-if="tenantAccountStore?.userInfo?.workStatus === 0" command="offline">
                          <el-link type="success" underline="never">
                            <div class="w-2 h-2 rounded-full bg-[#70B603]"></div>
                            <span class="text-xs ml-2">在线</span>
                          </el-link>
                        </el-dropdown-item>
                        <el-dropdown-item v-else-if="tenantAccountStore?.userInfo?.workStatus === 1" command="online">
                          <el-link type="info" underline="never">
                            <div class="w-2 h-2 rounded-full bg-[#AAAAAA]"></div>
                            <span class="text-xs ml-2">离线</span>
                          </el-link>
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </el-dropdown-item>
              <div class="flex items-center">
                <el-dropdown-item :disabled="tenantAccountStore?.userInfo?.permSetpwd === 0" command="updatePwd" divided>修改密码</el-dropdown-item>
                <span class="mx-2 text-stone-300"> | </span>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </div>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <UpdatePasswordVisible
        :row-data="tenantAccountStore?.userInfo"
        :show-update-pwd-visible="updatePwdVisible"
        @update:showUpdatePwdVisible="updatePwdVisible = $event"
    />
  </div>
</template>

<style lang="scss" scoped>
.navbar-container {
  display: flex;
  align-items: center;
  padding: 0 20px;
  height: 60px;
  box-shadow: 0 0 8px 3px rgba(0, 0, 0, 0.1);

  .navbar-item {
    position: relative;
    height: 60px;
    cursor: pointer;

    &:hover {
      color: #5861FE;
    }

    &.active {
      color: #5861FE;
    }
  }
}
</style>
