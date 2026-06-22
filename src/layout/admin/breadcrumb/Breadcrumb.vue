<script setup lang="js">
import {useRoute} from "vue-router";

const route = useRoute()
const breadcrumb = ref([])

const resolveDynamicBreadcrumbTitle = (item, index, items) => {
  const isLastItem = index === items.length - 1

  if (!isLastItem || route.name !== 'circularPlanCreate') {
    return item.title
  }

  if (route.query.mode === 'updateContent') {
    return '修改循环任务话术'
  }

  if (route.query.mode === 'updateObject') {
    return '修改循环任务群发对象'
  }

  return item.title
}

const getBreadcrumbs = () => {
  const items = [
    {title: '首页', path: '/admin'},
    ...route.meta.breadcrumbs || []
  ]

  breadcrumb.value = items.map((item, index) => ({
    ...item,
    title: resolveDynamicBreadcrumbTitle(item, index, items)
  }))
}

// 监听路由变化，更新面包屑
watch(() => [route.path, route.query.mode], () => {
  getBreadcrumbs()
})

onMounted(() => {
  getBreadcrumbs()
})
</script>

<template>
  <div class="px-5 shadow-custom py-2">
    <el-breadcrumb>
      <el-breadcrumb-item
          v-for="item in breadcrumb"
          :key="item.path"
      >
        {{ item.title }}
      </el-breadcrumb-item>
    </el-breadcrumb>
  </div>
</template>

<style scoped lang="scss">

</style>
