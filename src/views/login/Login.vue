<script lang="js" setup>
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import bgUrl from "@/assets/images/bg.webp";

const tenantAccountStore = useTenantAccountStore();
const loginFormRef = ref();
const loading = ref(false);
// 登录表单数据
const loginForm = ref({
  accountName: null,
  accountPwd: null
});
// 登录表单验证规则
const loginRules = ref({
  accountName: [
    {required: true, message: '请输入用户名', trigger: 'blur'},
    {min: 1, max: 20, message: '长度在 1 到 20 个字符', trigger: 'blur'},
    {pattern: /^[a-zA-Z0-9_]+$/, message: '用户名只能由字母、数字、下划线组成', trigger: 'blur'}
  ],
  accountPwd: [
    {required: true, message: '请输入密码', trigger: 'blur'},
    {min: 1, max: 20, message: '长度在 1 到 20 个字符', trigger: 'blur'},
    {pattern: /^[a-zA-Z0-9_]+$/, message: '密码只能由字母、数字、下划线组成', trigger: 'blur'}
  ]
});
const handleLogin = () => {
  loginFormRef.value.validate(async valid => {
    if (valid) {
      loading.value = true
      await tenantAccountStore.handleLogin(loginForm.value)
      loading.value = false
    }
  })
};

</script>

<template>
  <div
      class="fixed inset-0 -z-10 bg-cover bg-no-repeat bg-left bg-fixed"
      :style="{ backgroundImage: `url(${bgUrl})` }"
  >
    <div class="relative h-full w-full">
      <!-- 其他登录相关内容 -->
      <div class="absolute left-1/2 top-1/2 flex w-[400px] flex-col items-center rounded-[13px] bg-white p-5 shadow-[0_0_10px_rgba(0,0,0,0.1)] [transform:translate(50%,-60%)]">
        <svg-icon icon-class="logo" size="100"/>
        <div class="my-10 text-2xl font-bold text-[#555555]">大麦Messenger客服管理系统</div>
        <el-form
            class="w-full"
            ref="loginFormRef"
            :model="loginForm"
            :rules="loginRules"
            label-width="0px"
            @keyup.enter="handleLogin"
        >
          <el-form-item prop="accountName">
            <el-input v-model="loginForm.accountName" input-style="height:50px;" placeholder="请输入用户名">
              <template #prefix>
                <svg-icon icon-class="user" size="24" color="#55555599"/>
              </template>
            </el-input>
          </el-form-item>
          <el-form-item prop="accountPwd">
            <el-input v-model="loginForm.accountPwd" input-style="height:50px;" placeholder="请输入密码" show-password>
              <template #prefix>
                <svg-icon icon-class="lock" size="24" color="#55555599"/>
              </template>
            </el-input>
          </el-form-item>
          <el-form-item>
            <el-button :loading="loading" type="primary" class="!h-[50px] !w-full" @click="handleLogin">登录</el-button>
          </el-form-item>
        </el-form>
      </div>

      <div class="absolute bottom-5 left-1/2 -translate-x-1/2 text-center text-xs text-white">
        <div>Copyright © 2024-2026, All Rights Reserved.</div>
      </div>
    </div>
  </div>
</template>