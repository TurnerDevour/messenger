<script setup>
import {CircleCloseFilled} from '@element-plus/icons-vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  checkAll: {
    type: Boolean,
    default: false,
  },
  isIndeterminate: {
    type: Boolean,
    default: false,
  },
  selectedCount: {
    type: Number,
    default: 0,
  },
  isDisabled: {
    type: Boolean,
    default: true,
  },
  isOverLimit: {
    type: Boolean,
    default: false,
  },
  canShowBatchSetGroup: {
    type: Boolean,
    default: true,
  },
  permShift: {
    type: Number,
    default: 0,
  },
  isEnglish: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'check-all-change',
  'trigger-click',
  'close',
  'set-group',
  'assign-session',
  'set-top',
  'cancel-top',
  'set-collect',
  'cancel-collect',
  'set-quiet',
  'cancel-quiet',
  'set-unread',
  'set-read',
  'set-invalid',
  'cancel-invalid',
])
</script>

<template>
  <transition name="slide-up">
    <div v-show="props.visible" class="absolute bottom-0 w-[320px] h-11 bg-white shadow-top z-10">
      <div class="flex items-center justify-between h-11 px-2 border-b">
        <div class="flex items-center">
          <el-checkbox :model-value="props.checkAll" :indeterminate="props.isIndeterminate" @change="emit('check-all-change', $event)">全选</el-checkbox>
          <el-divider direction="vertical"/>
          <el-text>已选 {{ props.selectedCount }} 人</el-text>
        </div>
        <div class="relative flex items-center" @click.stop="emit('trigger-click')">
          <el-dropdown placement="top" trigger="click" :disabled="props.isDisabled || props.isOverLimit">
            <el-link type="primary" underline="never" :disabled="props.isDisabled">批量操作</el-link>
            <template #dropdown>
              <el-dropdown-menu class="batch-operation-dropdown-menu">
                <div v-if="props.canShowBatchSetGroup" class="batch-operation-dropdown-menu__row">
                  <el-dropdown-item class="batch-operation-dropdown-menu__item batch-operation-dropdown-menu__item--full batch-operation-dropdown-menu__item--left" @click="emit('set-group')">
                    {{ props.isEnglish ? 'Set Group' : '设置分组' }}
                  </el-dropdown-item>
                  <div class="batch-operation-dropdown-menu__item batch-operation-dropdown-menu__item--full"></div>
                </div>
                <div v-if="props.permShift === 1" class="batch-operation-dropdown-menu__row">
                  <el-dropdown-item class="batch-operation-dropdown-menu__item batch-operation-dropdown-menu__item--full batch-operation-dropdown-menu__item--left" @click="emit('assign-session')">
                    {{ props.isEnglish ? 'Session Transfer' : '会话转移' }}
                  </el-dropdown-item>
                  <div class="batch-operation-dropdown-menu__item batch-operation-dropdown-menu__item--full"></div>
                </div>
                <div class="batch-operation-dropdown-menu__row">
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('set-top')">
                    {{ props.isEnglish ? 'Pin Top' : '设置置顶' }}
                  </el-dropdown-item>
                  <el-divider direction="vertical"/>
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('cancel-top')">
                    {{ props.isEnglish ? 'Unpin' : '取消置顶' }}
                  </el-dropdown-item>
                </div>
                <div class="batch-operation-dropdown-menu__row">
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('set-collect')">
                    {{ props.isEnglish ? 'Collect' : '设置收藏' }}
                  </el-dropdown-item>
                  <el-divider direction="vertical"/>
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('cancel-collect')">
                    {{ props.isEnglish ? 'Cancel Collect' : '取消收藏' }}
                  </el-dropdown-item>
                </div>
                <div class="batch-operation-dropdown-menu__row">
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('set-quiet')">
                    {{ props.isEnglish ? 'Mute' : '免打扰' }}
                  </el-dropdown-item>
                  <el-divider direction="vertical"/>
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('cancel-quiet')">
                    {{ props.isEnglish ? 'Unmute' : '关闭免打扰' }}
                  </el-dropdown-item>
                </div>
                <div class="batch-operation-dropdown-menu__row">
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('set-unread')">
                    {{ props.isEnglish ? 'Make Unread' : '标记未读' }}
                  </el-dropdown-item>
                  <el-divider direction="vertical"/>
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('set-read')">
                    {{ props.isEnglish ? 'Make Read' : '标记已读' }}
                  </el-dropdown-item>
                </div>
                <div class="batch-operation-dropdown-menu__row">
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('set-invalid')">
                    {{ props.isEnglish ? 'Mark Invalid' : '无效会话' }}
                  </el-dropdown-item>
                  <el-divider direction="vertical"/>
                  <el-dropdown-item class="batch-operation-dropdown-menu__item" @click="emit('cancel-invalid')">
                    {{ props.isEnglish ? 'Unmark' : '取消无效' }}
                  </el-dropdown-item>
                </div>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <button type="button" class="batch-operation-close-btn" @click="emit('close')">
            <el-icon :size="20">
              <CircleCloseFilled/>
            </el-icon>
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="scss">
.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(100%);
  opacity: 0;
}

.slide-up-enter-to,
.slide-up-leave-from {
  transform: translateY(0);
  opacity: 1;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

:deep(.batch-operation-dropdown-menu) {
  width: 200px;
  padding: 4px 0;
  overflow-x: hidden;
}

:deep(.batch-operation-dropdown-menu__row) {
  display: flex;
  align-items: center;
}

:deep(.batch-operation-dropdown-menu__item) {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

:deep(.batch-operation-dropdown-menu__item--full) {
  width: 100%;
}

:deep(.batch-operation-dropdown-menu__item--left) {
  justify-content: flex-start;
}

.batch-operation-close-btn {
  position: absolute;
  top: -24px;
  right: -14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: color 0.2s ease, background-color 0.2s ease;

  &:hover {
    color: #5861FE;
    background: #f5f7ff;
  }
}

.shadow-top {
  box-shadow: 0 -4px 6px rgba(0, 0, 0, 0.1);
}
</style>

