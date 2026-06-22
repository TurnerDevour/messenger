<script lang="js" setup>
import {uploadAuthCode} from "@/api/oauth.js";
import {Check, Close} from "@element-plus/icons-vue";
import {useRouter} from 'vue-router'
import {ElMessage} from "element-plus";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {getAuthRedirectUri} from "@/utils/oauth.js";


const router = useRouter()
const tenantAccountStore = useTenantAccountStore()
const token = tenantAccountStore?.token

// 从URL中获取code、state、error=access_denied
const urlError = ref(null)
const redirectUri = getAuthRedirectUri();
let urlState, urlCode;
const getUrlParams = async () => {
  try {
    const urlParams = new URLSearchParams(window.location.search);
    urlState = urlParams.get('state');
    urlCode = urlParams.get('code');
    urlError.value = urlParams.get('error');

    if (urlError.value) {
      ElMessage.error('用户拒绝授权')
      return
    }

    if (urlState && urlCode) {
      const res = await uploadAuthCode({
        code: urlCode,
        state: urlState,
        redirectUri: redirectUri
      })

      if (res.status === 0) {
        ElMessage.success('授权成功')
      }
    }
  } catch (e) {
    console.log(e)
  }
}

let timer = null
const countdown = ref(5)
const startCountdown = () => {
  timer = setInterval(() => {
    countdown.value--
    if (countdown.value === 0) {
      clearInterval(timer)
      if (!token) return
      router.replace('/fbAccountIntegration')
    }
  }, 1000)
}


onMounted(() => {
  getUrlParams()
  startCountdown()
})

onBeforeUnmount(() => {
  if (timer) {
    clearInterval(timer)
  }
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50">
    <div class="text-center">
      <div class="success-icon mb-6">
        <div :class="urlError ? 'icon-error-circle' : 'icon-success-circle'">
          <template v-if="urlError">
            <el-icon color="#ffffff" size="48">
              <Close/>
            </el-icon>
          </template>
          <template v-else>
            <el-icon color="#ffffff" size="48">
              <Check/>
            </el-icon>
          </template>
        </div>
      </div>
      <h1 v-if="urlError" class="text-2xl font-bold text-gray-800 mb-4">拒绝授权</h1>
      <h1 v-else class="text-2xl font-bold text-gray-800 mb-4">授权成功</h1>
      <p class="text-gray-600 text-xl">
        <span v-if="token" class="countdown-text">
          <span class="text-blue-500 font-bold text-3xl">{{ countdown }}</span>
          <span>秒后自动跳转</span>
        </span>
        <span v-else>请在大麦Messenger-Scrm系统中查看</span>
      </p>
      <div class="absolute top-0 left-0 w-full h-full -z-10">
        <div class="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-100 rounded-full filter blur-3xl opacity-20"></div>
        <div class="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-50 rounded-full filter blur-3xl opacity-20"></div>
      </div>
    </div>
  </div>
</template>
<style lang="scss" scoped>
.success-icon {
  position: relative;
  display: inline-block;
}

.icon-success-circle {
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 6px rgba(59, 130, 246, 0.2);
  animation: scale-up 0.3s ease-out;
}

.icon-error-circle {
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #f6413b 0%, #cc3a2a 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 6px rgba(59, 130, 246, 0.2);
  animation: scale-up 0.3s ease-out;
}

@keyframes scale-up {
  0% {
    transform: scale(0.8);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.countdown-text {
  animation: fade-in 0.3s ease-out;
}

@keyframes fade-in {
  0% {
    opacity: 0;
    transform: translateY(10px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
