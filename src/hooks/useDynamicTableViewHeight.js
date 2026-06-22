import {computed, nextTick, onMounted, ref, watch} from 'vue'

export default function useDynamicTableViewHeight(tableHeight, watchSources = [], options = {}) {
  const {
    layoutOffset = 310,
    minHeight = 240,
  } = options

  const searchFormRef = ref()
  const searchFormHeight = ref(0)

  const updateSearchFormHeight = async () => {
    await nextTick()
    const formEl = searchFormRef.value?.$el || searchFormRef.value
    searchFormHeight.value = formEl?.offsetHeight || 0
  }

  const tableViewHeight = computed(() => Math.max(tableHeight.value - searchFormHeight.value - layoutOffset, minHeight))

  watch([tableHeight, ...watchSources], () => {
    updateSearchFormHeight()
  }, {flush: 'post'})

  onMounted(() => {
    updateSearchFormHeight()
  })

  return {
    searchFormRef,
    searchFormHeight,
    tableViewHeight,
    updateSearchFormHeight,
  }
}

