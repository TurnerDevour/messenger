<script setup>
import {CaretBottom, Check} from '@element-plus/icons-vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  width: {
    type: Number,
    default: 400,
  },
  permProxyUser: {
    type: Number,
    default: 0,
  },
  groupId: {
    type: [String, Number],
    default: null,
  },
  employeeName: {
    type: String,
    default: null,
  },
  groupList: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
  csDataList: {
    type: Array,
    default: () => [],
  },
  currentUserId: {
    type: [String, Number],
    default: null,
  },
  isAllCustomerServiceActive: {
    type: Boolean,
    default: false,
  },
  isCustomerServiceSelected: {
    type: Function,
    default: () => false,
  },
  selectedCustomerServiceCount: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits([
  'update:visible',
  'update:group-id',
  'update:employee-name',
  'show',
  'hide',
  'search',
  'toggle-all',
  'toggle-item',
  'reset',
  'confirm',
])

const visibleModel = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value),
})

const groupIdModel = computed({
  get: () => props.groupId,
  set: (value) => emit('update:group-id', value),
})

const employeeNameModel = computed({
  get: () => props.employeeName,
  set: (value) => emit('update:employee-name', value),
})
</script>

<template>
  <el-popover
      v-model:visible="visibleModel"
      :width="props.width"
      trigger="click"
      placement="bottom-start"
      @show="emit('show')"
      @hide="emit('hide')"
  >
    <template #reference>
      <el-icon :size="16">
        <CaretBottom/>
      </el-icon>
    </template>

    <div>
      <div v-if="props.permProxyUser !== 0">
        <el-input
            v-model="employeeNameModel"
            placeholder="可输入客服搜索"
            clearable
            suffix-icon="Search"
            @input="emit('search')"
        >
          <template #prepend>
            <el-select
                v-model="groupIdModel"
                placeholder="请输入"
                style="width: 140px;background: #FFFFFF;"
                clearable
                :teleported="false"
                @mousedown.stop
                @click.stop
                @change="emit('search')"
            >
              <el-option
                  v-for="item in props.groupList"
                  :key="item.id"
                  :label="item.groupName"
                  :value="item.id"
              />
            </el-select>
          </template>
        </el-input>
      </div>

      <div class="mt-2 rounded-lg border-[#EBEEF5] overflow-hidden">
        <div
            class="flex items-center justify-between px-4 h-8 border-b border-[#EBEEF5] bg-[#FFFFFF] cursor-pointer transition-colors"
            :class="props.isAllCustomerServiceActive ? 'bg-[#F4F6FF]' : 'hover:bg-[#F5F7FA]'"
            @click="emit('toggle-all')"
        >
          <span class="text-sm font-medium" :style="{ color: props.isAllCustomerServiceActive ? '#5861FE' : '#303133' }">
            全部客服
          </span>
          <div class="w-5 h-5 ml-3 flex items-center justify-center">
            <el-icon v-if="props.isAllCustomerServiceActive" size="14" color="#5861FE">
              <Check/>
            </el-icon>
          </div>
        </div>

        <el-scrollbar height="250px" v-loading="props.loading">
          <div v-if="props.csDataList.length > 0" class="py-1">
            <div
                v-for="item in props.csDataList"
                :key="item.id"
                class="flex items-center justify-between px-4 h-8 cursor-pointer transition-colors"
                :class="props.isCustomerServiceSelected(item.id) ? 'bg-[#F4F6FF]' : 'hover:bg-[#F5F7FA]'"
                @click="emit('toggle-item', item)"
            >
              <div class="flex items-center flex-1 min-w-0">
                <span
                    class="text-sm truncate"
                    :style="{ color: props.isCustomerServiceSelected(item.id) ? '#5861FE' : '#303133' }"
                >
                  {{ item.employeeName || '-' }}
                </span>
                <span class="ml-2 text-xs text-[#909399] flex-shrink-0">（{{ item.fansCount ?? 0 }}）</span>
                <span v-if="item.id === props.currentUserId">（我）</span>
              </div>

              <div class="w-5 h-5 ml-3 flex items-center justify-center" :style="{ borderColor: props.isCustomerServiceSelected(item.id) ? '#5861FE' : '#DCDFE6' }">
                <el-icon v-if="props.isCustomerServiceSelected(item.id)" size="14" color="#5861FE">
                  <Check/>
                </el-icon>
              </div>
            </div>
          </div>
          <div v-else class="py-10">
            <el-empty :image-size="60" description="暂无客服数据"/>
          </div>
        </el-scrollbar>

        <div class="flex items-center justify-between px-4 h-14 border-t border-[#EBEEF5] bg-white">
          <span class="text-sm text-[#606266]">已选 {{ props.selectedCustomerServiceCount }} 位客服</span>
          <div class="flex items-center">
            <el-button plain @click="emit('reset')">重置</el-button>
            <el-button type="primary" class="ml-3" @click="emit('confirm')">筛选</el-button>
          </div>
        </div>
      </div>
    </div>
  </el-popover>
</template>