<template>
  <el-pagination
      v-bind="paginationProps"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
  />
</template>

<script setup>
import {ref, watch} from 'vue';

const props = defineProps({
      total: {
        required: true,
        type: Number,
        default: 1000
      },
      pageSize: {
        required: true,
        type: Number,
        default: 100
      },
      currentPage: {
        required: true,
        type: Number,
        default: 1
      },
      pageSizes: {
        type: Array,
        default: () => [20, 50, 100, 200, 300, 500]
      },
      size: {
        type: String,
        default:
            'small'
      }
      ,
      disabled: {
        type: Boolean,
        default:
            false
      }
      ,
      background: {
        type: Boolean,
        default:
            true
      }
      ,
      layout: {
        type: String,
        default:
            'total, prev, pager, next, jumper'
      }
    })
;

const emit = defineEmits(['update:currentPage', 'update:pageSize']);

const paginationProps = ref({
  total: props.total,
  pageSize: props.pageSize,
  currentPage: props.currentPage,
  pageSizes: props.pageSizes,
  size: props.size,
  disabled: props.disabled,
  background: props.background,
  layout: props.layout
});

watch(() => props.total, (newTotal) => {
  paginationProps.value.total = newTotal;
});

watch(() => props.pageSize, (newPageSize) => {
  paginationProps.value.pageSize = newPageSize;
});

watch(() => props.currentPage, (newCurrentPage) => {
  paginationProps.value.currentPage = newCurrentPage;
});

const handleSizeChange = (newSize) => {
  emit('update:pageSize', newSize);
};

const handleCurrentChange = (newPage) => {
  emit('update:currentPage', newPage);
};
</script>

<style scoped>
/* 在这里添加自定义样式 */
</style>
