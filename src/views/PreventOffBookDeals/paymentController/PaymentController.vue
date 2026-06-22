<script setup>
import {getTenantInfo, updateTenantInfo} from "@/api/tenantInfo.js";

const violationPayment = ref(0)
const aliPayValue = ref(0)
const wechatPayValue = ref(0)
const encryptionWalletCode = ref(0)
const encryptionWalletAddress = ref(0)

// 获取租户信息
const getTenantData = async () => {
  try {
    const res = await getTenantInfo()
    if (res.status === 0) {
      violationPayment.value = res.data.violationPayment
      aliPayValue.value = violationPayment.value
      wechatPayValue.value = violationPayment.value
      encryptionWalletCode.value = violationPayment.value
      encryptionWalletAddress.value = violationPayment.value
    }
  } catch (e) {
    console.log(e)
  }
}

const loading = ref(false)
const handleSwitchChange = async (value) => {
  loading.value = true
  try {
    const res = await updateTenantInfo({
      violationPayment: value
    })
    if (res.status === 0) {
      ElMessage({
        type: value === 1 ? 'success' : 'info',
        message: value === 1 ? '已开启收款防控功能' : '已关闭收款防控功能'
      })
    }
    await getTenantData()

    loading.value = false
  } catch (e) {
    loading.value = false
    console.log(e)
  }
}

onMounted(() => {
  getTenantData()
})
</script>

<template>
  <div class="p-4">
    <div class="flex items-center">
      <span class="text-lg">收款防控</span>
      <el-switch
          :loading="loading"
          class="ml-4 mt-0.5"
          v-model="violationPayment"
          size="large"
          active-text="开启"
          inactive-text="关闭"
          :active-value="1"
          :inactive-value="0"
          inline-prompt
          style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
          @change="handleSwitchChange"
      />
    </div>

    <div class="border mt-2">
      <!--支付宝-->
      <div class="p-2 flex items-center border-b">
        <div class="flex-1">
          <span class="text-xs text-[#999999]">支付宝收款码防控：</span>
          <el-switch
              disabled
              v-model="aliPayValue"
              size="large"
              active-text="开启"
              inactive-text="关闭"
              :active-value="1"
              :inactive-value="0"
              inline-prompt
              style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
          />
          <span class="text-xs text-[#999999] ml-5">开启后，当给客户发送</span>
          <span class="text-xs text-red-600">支付宝收款码（图片）</span>
          <span class="text-xs text-[#999999]">时，系统会自动检测并通知管理员。</span>
        </div>
        <div class="text-xs text-[#999999] cursor-pointer">[查看示例]</div>
      </div>
      <!--微信-->
      <div class="p-2 flex items-center border-b">
        <div class="flex-1">
          <span class="text-xs text-[#999999]">微信收款码防控：</span>
          <el-switch
              disabled
              v-model="wechatPayValue"
              size="large"
              active-text="开启"
              inactive-text="关闭"
              :active-value="1"
              :inactive-value="0"
              inline-prompt
              style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
          />
          <span class="text-xs text-[#999999] ml-5">开启后，当给客户发送</span>
          <span class="text-xs text-red-600">微信收款码（图片）</span>
          <span class="text-xs text-[#999999]">时，系统会自动检测并通知管理员。</span>
        </div>
        <div class="text-xs text-[#999999] cursor-pointer">[查看示例]</div>
      </div>
      <!--加密钱包收款码-->
      <div class="p-2 flex items-center border-b">
        <div class="flex-1">
          <span class="text-xs text-[#999999]">加密钱包收款码防控：</span>
          <el-switch
              disabled
              v-model="encryptionWalletCode"
              size="large"
              active-text="开启"
              inactive-text="关闭"
              :active-value="1"
              :inactive-value="0"
              inline-prompt
              style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
          />
          <span class="text-xs text-[#999999] ml-5">开启后，当给客户发送</span>
          <span class="text-xs text-red-600">加密钱包收款码（图片）</span>
          <span class="text-xs text-[#999999]">时，系统会自动检测并通知管理员。</span>
        </div>
        <div class="text-xs text-[#999999] cursor-pointer">[查看示例]</div>
      </div>
      <!--加密钱包地址防控-->
      <div class="p-2 flex items-center">
        <div class="flex-1">
          <span class="text-xs text-[#999999]">加密钱包地址防控：</span>
          <el-switch
              disabled
              v-model="encryptionWalletAddress"
              size="large"
              active-text="开启"
              inactive-text="关闭"
              :active-value="1"
              :inactive-value="0"
              inline-prompt
              style="--el-switch-on-color: #5861FE; --el-switch-off-color: #DCDFE6"
          />
          <span class="text-xs text-[#999999] ml-5">开启后，当给客户发送</span>
          <span class="text-xs text-red-600">加密钱包地址（文字）</span>
          <span class="text-xs text-[#999999]">时，系统会自动检测并通知管理员。</span>
        </div>
        <div class="text-xs text-[#999999] cursor-pointer">[查看示例]</div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">

</style>