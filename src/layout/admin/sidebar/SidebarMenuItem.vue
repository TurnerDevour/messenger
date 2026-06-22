<script setup>
import ElementIcon from '@/components/ElementIcon/index.vue'

const props = defineProps({
  route: {
    type: Object,
    required: true,
  },
})
</script>

<template>
  <template v-if="route.children && route.children.length > 0">
    <el-sub-menu :index="route.path">
      <template #title>
        <el-icon v-if="route.meta.icon">
          <ElementIcon :name="route.meta.icon"/>
        </el-icon>
        <span :title="route.meta.title" class="truncate">{{ route.meta.title }}</span>
      </template>
      <SidebarMenuItem
          v-for="child in route.children"
          :key="child.path"
          :route="child"
      />
    </el-sub-menu>
  </template>
  <template v-else>
    <template v-if="route.meta && route.meta.showMenu">
      <el-menu-item :index="route.path">
        <el-icon v-if="route.meta.icon">
          <ElementIcon :name="route.meta.icon"/>
        </el-icon>
        <template #title>
          <span :title="route.meta.title" class="truncate">{{ route.meta.title }}</span>
        </template>
      </el-menu-item>
    </template>
  </template>
</template>

<style lang="scss" scoped>

</style>
