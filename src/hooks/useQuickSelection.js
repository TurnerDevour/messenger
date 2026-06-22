import {ElMessageBox} from 'element-plus'
import {computed, nextTick, ref, unref} from 'vue'

const DEFAULT_PROMPT_OPTIONS = {
  confirmButtonText: '确定',
  cancelButtonText: '取消',
  inputPattern: /^[1-9]\d*$/,
  inputErrorMessage: '请输入大于 0 的整数',
  confirmButtonClass: "messagebox-custom-confirm-btn",
  cancelButtonClass: "messagebox-page-custom-cancel-btn",
}

const isValidValue = (value) => value !== undefined && value !== null

export default function useQuickSelection(options) {
  const {
    tableRef,
    dataList,
    total,
    keyField = 'id',
    buildQuickQueryCondition,
    manualCountPromptOptions = {},
  } = options

  const isSyncingSelection = ref(false)
  const isAllSelectedDisplay = ref(false)
  const manualSelectedCount = ref(null)
  const selectedRows = ref([])
  const selectedIds = ref(new Set())

  const getRowKey = (row) => row?.[keyField]
  const getCurrentRows = () => Array.isArray(unref(dataList)) ? unref(dataList) : []
  const getValidRows = (rows) => rows.filter(row => isValidValue(getRowKey(row)))

  const displaySelectedCount = computed(() => {
    const totalCount = Number(unref(total) || 0)

    if (manualSelectedCount.value !== null) {
      return Math.min(manualSelectedCount.value, totalCount)
    }

    return isAllSelectedDisplay.value ? totalCount : selectedIds.value.size
  })
  const isQuickSelectMode = computed(() => isAllSelectedDisplay.value || manualSelectedCount.value !== null)
  const selectedList = computed(() => [...selectedRows.value])
  const selectionListForDialog = computed(() => isQuickSelectMode.value ? [] : selectedList.value)
  const selectedQueryCondition = computed(() => {
    if (!isQuickSelectMode.value || !buildQuickQueryCondition) {
      return null
    }

    return buildQuickQueryCondition()
  })

  const resetSelectionState = () => {
    selectedRows.value = []
    selectedIds.value = new Set()
    isAllSelectedDisplay.value = false
    manualSelectedCount.value = null
  }

  const syncSelectedFromCurrentPage = () => {
    const $table = unref(tableRef)
    if (!$table) {
      return
    }

    const checkedRows = getValidRows($table.getCheckboxRecords?.() || [])
    const currentPageRows = getValidRows(getCurrentRows())
    const currentPageIdSet = new Set(currentPageRows.map(row => getRowKey(row)))

    selectedRows.value = selectedRows.value.filter(row => !currentPageIdSet.has(getRowKey(row)))
    selectedIds.value = new Set([...selectedIds.value].filter(id => !currentPageIdSet.has(id)))

    checkedRows.forEach(row => {
      selectedIds.value.add(getRowKey(row))
    })

    const selectedRowMap = new Map(selectedRows.value.map(row => [getRowKey(row), row]))
    checkedRows.forEach(row => {
      selectedRowMap.set(getRowKey(row), row)
    })

    selectedRows.value = Array.from(selectedRowMap.values())
  }

  const applyPageSelection = async () => {
    const $table = unref(tableRef)
    if (!$table) {
      return
    }

    isSyncingSelection.value = true
    try {
      await $table.clearCheckboxRow()
      await nextTick()

      const rowsToSelect = getValidRows(getCurrentRows()).filter(row => selectedIds.value.has(getRowKey(row)))
      if (rowsToSelect.length > 0) {
        await $table.setCheckboxRow(rowsToSelect, true)
      }
    } finally {
      isSyncingSelection.value = false
    }
  }

  const selectCurrentPageRows = async () => {
    const currentRows = getValidRows(getCurrentRows())

    currentRows.forEach(row => {
      selectedIds.value.add(getRowKey(row))
    })

    const selectedRowMap = new Map(selectedRows.value.map(row => [getRowKey(row), row]))
    currentRows.forEach(row => {
      selectedRowMap.set(getRowKey(row), row)
    })

    selectedRows.value = Array.from(selectedRowMap.values())

    await nextTick()
    await applyPageSelection()
  }

  const selectManualCountRows = async (count) => {
    const previewRows = getValidRows(getCurrentRows()).slice(0, count)

    selectedRows.value = [...previewRows]
    selectedIds.value = new Set(previewRows.map(row => getRowKey(row)))

    await nextTick()
    await applyPageSelection()
  }

  const syncQuickSelectionState = async () => {
    const totalCount = Number(unref(total) || 0)

    if (manualSelectedCount.value !== null) {
      if (totalCount <= 0) {
        manualSelectedCount.value = null
        isAllSelectedDisplay.value = false
        selectedRows.value = []
        selectedIds.value = new Set()
        await applyPageSelection()
        return
      }

      const nextManualSelectedCount = Math.min(manualSelectedCount.value, totalCount)

      if (manualSelectedCount.value !== nextManualSelectedCount) {
        manualSelectedCount.value = nextManualSelectedCount
      }

      await selectManualCountRows(nextManualSelectedCount)
      return
    }

    if (isAllSelectedDisplay.value) {
      if (totalCount <= 0) {
        isAllSelectedDisplay.value = false
        selectedRows.value = []
        selectedIds.value = new Set()
        await applyPageSelection()
        return
      }

      await selectCurrentPageRows()
    }
  }

  watch([
    () => Number(unref(total) || 0),
    () => getCurrentRows(),
  ], async () => {
    if (!isQuickSelectMode.value) {
      return
    }

    await syncQuickSelectionState()
  })

  const handleSelectionChange = () => {
    if (isSyncingSelection.value) {
      return
    }

    isAllSelectedDisplay.value = false
    manualSelectedCount.value = null
    syncSelectedFromCurrentPage()
  }

  const handleSelectionAllChange = () => {
    if (isSyncingSelection.value) {
      return
    }

    isAllSelectedDisplay.value = false
    manualSelectedCount.value = null
    syncSelectedFromCurrentPage()
  }

  const handleSelectAll = async () => {
    if (getValidRows(getCurrentRows()).length === 0) {
      resetSelectionState()
      return
    }

    manualSelectedCount.value = null
    isAllSelectedDisplay.value = true
    await selectCurrentPageRows()
  }

  const handleInputSelectNum = async () => {
    try {
      const totalCount = Number(unref(total) || 0)
      const {value} = await ElMessageBox.prompt('请输入勾选数量', '输入勾选数量', {
        ...DEFAULT_PROMPT_OPTIONS,
        inputValue: displaySelectedCount.value > 0 ? String(displaySelectedCount.value) : '',
        inputValidator: (inputValue) => {
          if (!/^[1-9]\d*$/.test(inputValue)) {
            return '请输入大于 0 的整数'
          }

          if (Number(inputValue) > totalCount) {
            return `输入数量不能超过 ${totalCount}`
          }

          return true
        },
        ...manualCountPromptOptions,
      })

      const selectedCount = Number(value)
      manualSelectedCount.value = selectedCount
      isAllSelectedDisplay.value = false
      await selectManualCountRows(selectedCount)
    } catch (e) {
      const action = typeof e === 'string' ? e : e?.action
      if (!['cancel', 'close'].includes(action)) {
        console.log(e)
      }
    }
  }

  const handleClearAll = async () => {
    const $table = unref(tableRef)
    resetSelectionState()

    if (!$table) {
      return
    }

    await $table.clearCheckboxRow()
  }

  return {
    isSyncingSelection,
    isAllSelectedDisplay,
    manualSelectedCount,
    selectedRows,
    selectedIds,
    selectedList,
    displaySelectedCount,
    isQuickSelectMode,
    selectionListForDialog,
    selectedQueryCondition,
    resetSelectionState,
    syncSelectedFromCurrentPage,
    applyPageSelection,
    selectCurrentPageRows,
    selectManualCountRows,
    handleSelectionChange,
    handleSelectionAllChange,
    handleSelectAll,
    handleInputSelectNum,
    handleClearAll,
  }
}

