<script lang="js" setup>
import {ElMessage} from "element-plus";
import {useRouter} from "vue-router";
import {zhCn, en} from "element-plus/es/locale/index";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {removePersistedAuthState} from "@/store/modules/persistKeys.js";
import {ARREARS, CHANNEL_USERS_CUS_UPDATE, CRONY_COMPLETED, FANS_READ, FANS_SYNC_COMPLETED, FANS_UNREAD, LOGIN_SUCCESS, MSG_DOWNLOAD_COMPLETE, NEW_SESSION, RECORD_MSG, REMOVE_SESSION, SYNC_FB_MSG, TRANSLATE} from "@/utils/EventConfig.js";
import useWebsocket from "@/hooks/useWebsocket.js";
import emitter from "@/hooks/useEventBus.js";
import {isWhiteListPath} from "@/router/whiteList.js";
import {useUnreadBrowserIndicator} from "@/hooks/useUnreadBrowserIndicator.js";

const router = useRouter()
const tenantAccountStore = useTenantAccountStore();
const sessionStore = useSessionStore();
const ws = ref(null);
const totalUnreadQty = computed(() => tenantAccountStore?.token ? (Number(sessionStore.allGroupList?.all?.unreadQty) || 0) : 0)
const hasPendingUnreadDot = ref(false)
const shouldShowUnreadDot = computed(() => totalUnreadQty.value > 0 || hasPendingUnreadDot.value)
const INCREMENTAL_MESSAGE_TITLE = '(1)大麦Msg客服系统'

const {showTemporaryTitle} = useUnreadBrowserIndicator(totalUnreadQty, shouldShowUnreadDot)

const markPendingUnreadDot = () => {
  hasPendingUnreadDot.value = true
}

watch(totalUnreadQty, (count) => {
  if ((Number(count) || 0) > 0 || (Number(count) || 0) === 0) {
    hasPendingUnreadDot.value = false
  }
}, {immediate: true})

const initWebsocket = (token) => {
  if (ws.value) {
    ws.value.disconnect()
  }

  ws.value = useWebsocket(token, (message) => {
    switch (message.cmd) {
      case LOGIN_SUCCESS: // 登录成功
        console.log('登录成功：', message)
        emitter.emit(LOGIN_SUCCESS, message)
        sessionStore.getAllGroupList()
        break;
      case CRONY_COMPLETED: // 接收会话同步完成消息
        console.log('接收会话同步完成消息：', message)
        emitter.emit(CRONY_COMPLETED, message)
        ElMessage.success('同步好友完成')
        break;
      case RECORD_MSG:  // 接收增量消息
        console.log('接收增量消息：', message)
        if (Number(message.messageDirection) === 1) {
          markPendingUnreadDot()
          showTemporaryTitle(INCREMENTAL_MESSAGE_TITLE, 3000)
          sessionStore.getAllGroupList()
        }
        emitter.emit(RECORD_MSG, message)
        break;
      case FANS_UNREAD: // 接收粉丝未读消息
        console.log('接收粉丝未读消息：', message)
        if ((Number(message?.unreadQty) || 0) > 0 || Number(message?.messageDirection) === 1) {
          markPendingUnreadDot()
        }
        emitter.emit(FANS_UNREAD, message)
        break;
      case FANS_READ: // 接收好友阅读消息
        console.log('接收粉丝阅读消息：', message)
        hasPendingUnreadDot.value = false
        emitter.emit(FANS_READ, message)
        break;
      case NEW_SESSION: // 接收新会话消息
        console.log('接收新会话消息：', message)
        emitter.emit(NEW_SESSION, message)
        break;
      case SYNC_FB_MSG: // 接收Facebook消息同步完成消息
        console.log('接收Facebook消息同步完成消息：', message)
        emitter.emit(SYNC_FB_MSG, message)
        break;
      case TRANSLATE: // 消息翻译完成消息
        console.log('消息翻译完成消息：', message)
        emitter.emit(TRANSLATE, message)
        break;
      case MSG_DOWNLOAD_COMPLETE: // 视频下载完成消息
        console.log('视频下载完成消息：', message)
        emitter.emit(MSG_DOWNLOAD_COMPLETE, message)
        break;
      case REMOVE_SESSION: // 接收会话移除消息
        console.log('接收会话移除消息：', message)
        emitter.emit(REMOVE_SESSION, message)
        break;
      case CHANNEL_USERS_CUS_UPDATE: // 接收渠道客户更新消息
        console.log('接收渠道客户更新消息：', message)
        emitter.emit(CHANNEL_USERS_CUS_UPDATE, message)
        break;
      case FANS_SYNC_COMPLETED: // 粉丝同步完成消息
        console.log('接收粉丝同步完成消息：', message)
        emitter.emit(FANS_SYNC_COMPLETED, message)
        ElMessage.success('同步粉丝完成')
        break;
      case ARREARS: // 接收产品过期消息
        tenantAccountStore.getUserInfoStorage()
        if ([1, 2].includes(tenantAccountStore.userInfo?.roleId)) {
          router.replace({path: '/admin'})
        } else {
          tenantAccountStore.logout()
        }
        ElMessage.error(message.arrearsMsg)
        emitter.emit(ARREARS, message)
        break;
    }
  });

  ws.value.connect();
}

// 监听token变化; 登录成功后更新token，初始化websocket连接
watch(() => tenantAccountStore?.token, (newToken, oldToken) => {
  if (!newToken) {
    if (ws.value) {
      ws.value.disconnect()
      ws.value = null
    }
    hasPendingUnreadDot.value = false
    removePersistedAuthState()
    return
  }

  if (newToken && newToken !== oldToken) {
    initWebsocket(newToken)
    sessionStore.getAllGroupList()
  }
});

// 页面加载或者刷新时，检查是否有token存在，若存在则初始化websocket连接
onMounted(() => {
  if (tenantAccountStore?.token) {
    initWebsocket(tenantAccountStore?.token)
    sessionStore.getAllGroupList()

    tenantAccountStore.getUserInfoStorage()

    if (isWhiteListPath(window.location.pathname)) {
      return
    }

    if (tenantAccountStore.userInfo?.permCs !== 1) {
      if ([1, 2].includes(tenantAccountStore.userInfo?.roleId)) {
        router.replace({path: '/admin'})
      } else {
        tenantAccountStore.logout()
      }
    }
  } else {
    removePersistedAuthState()
  }
})
</script>

<template>
  <el-config-provider :locale="zhCn" size="default">
    <router-view/>
  </el-config-provider>
</template>
