import {computed, ref, watch} from 'vue'

export const MAX_PARAM_BATCH_SELECTION_COUNT = 500

export function useBatchSessionSelection({activeSessionList, getCurrentUserId}) {
    const batchOperationVisile = ref(false)
    const dialogCheckedList = ref([])
    const isSelectAllMode = ref(false)
    const selectedSessionIdSet = ref(new Set())
    const unselectedSessionIdSet = ref(new Set())

    const normalizeSessionId = (id) => String(id)

    const clearBatchSelectionState = () => {
        dialogCheckedList.value = []
        isSelectAllMode.value = false
        selectedSessionIdSet.value = new Set()
        unselectedSessionIdSet.value = new Set()
    }

    const isSessionChecked = (sessionId) => {
        const normalizedId = normalizeSessionId(sessionId)
        return isSelectAllMode.value
            ? !unselectedSessionIdSet.value.has(normalizedId)
            : selectedSessionIdSet.value.has(normalizedId)
    }

    const selectedCount = computed(() => {
        const total = activeSessionList.value.length
        if (isSelectAllMode.value) {
            return Math.max(total - unselectedSessionIdSet.value.size, 0)
        }

        return selectedSessionIdSet.value.size
    })

    const getSelectedFanIds = () => {
        const ids = []
        for (const item of activeSessionList.value) {
            if (isSessionChecked(item.id)) {
                ids.push(item.id)
            }
        }

        return ids
    }

    const prepareDialogCheckedList = () => {
        dialogCheckedList.value = batchOperationVisile.value ? getSelectedFanIds() : []
    }

    const canShowBatchSetGroup = computed(() => {
        if (selectedCount.value === 0) return true

        const currentUserId = getCurrentUserId?.()
        if (currentUserId == null) {
            return false
        }

        const normalizedCurrentUserId = String(currentUserId)
        return activeSessionList.value.every(item => !isSessionChecked(item.id) || String(item.owner) === normalizedCurrentUserId)
    })

    const checkAll = computed(() => {
        const total = activeSessionList.value.length
        return total > 0 && selectedCount.value === total
    })

    const isIndeterminate = computed(() => {
        const total = activeSessionList.value.length
        return total > 0 && selectedCount.value > 0 && selectedCount.value < total
    })

    const isBatchActionOverLimit = computed(() => selectedCount.value > MAX_PARAM_BATCH_SELECTION_COUNT)
    const isBatchActionDisabled = computed(() => selectedCount.value === 0)
    const spacerHeight = computed(() => (batchOperationVisile.value ? 90 : 30))

    const handleCheckAllChange = (val) => {
        if (val) {
            isSelectAllMode.value = true
            selectedSessionIdSet.value = new Set()
            unselectedSessionIdSet.value = new Set()
        } else {
            clearBatchSelectionState()
        }
    }

    const handleSessionCheckChange = (sessionId, checked) => {
        dialogCheckedList.value = []

        const normalizedId = normalizeSessionId(sessionId)
        if (isSelectAllMode.value) {
            const nextUnselectedSet = new Set(unselectedSessionIdSet.value)
            if (checked) {
                nextUnselectedSet.delete(normalizedId)
            } else {
                nextUnselectedSet.add(normalizedId)
            }
            unselectedSessionIdSet.value = nextUnselectedSet
            return
        }

        const nextSelectedSet = new Set(selectedSessionIdSet.value)
        if (checked) {
            nextSelectedSet.add(normalizedId)
        } else {
            nextSelectedSet.delete(normalizedId)
        }

        if (activeSessionList.value.length > 0 && nextSelectedSet.size === activeSessionList.value.length) {
            isSelectAllMode.value = true
            selectedSessionIdSet.value = new Set()
            unselectedSessionIdSet.value = new Set()
            return
        }

        selectedSessionIdSet.value = nextSelectedSet
    }

    const closeBatchOperationWithoutReload = () => {
        batchOperationVisile.value = false
        clearBatchSelectionState()
    }

    watch(activeSessionList, (list) => {
        const validIds = new Set(list.map(item => normalizeSessionId(item.id)))

        if (isSelectAllMode.value) {
            if (unselectedSessionIdSet.value.size > 0) {
                unselectedSessionIdSet.value = new Set(
                    [...unselectedSessionIdSet.value].filter(id => validIds.has(id))
                )
            }

            if (list.length === 0) {
                clearBatchSelectionState()
            }
            return
        }

        if (selectedSessionIdSet.value.size > 0) {
            selectedSessionIdSet.value = new Set(
                [...selectedSessionIdSet.value].filter(id => validIds.has(id))
            )
        }
    })

    return {
        batchOperationVisile,
        dialogCheckedList,
        selectedCount,
        canShowBatchSetGroup,
        checkAll,
        isIndeterminate,
        isBatchActionOverLimit,
        isBatchActionDisabled,
        spacerHeight,
        clearBatchSelectionState,
        isSessionChecked,
        getSelectedFanIds,
        prepareDialogCheckedList,
        handleCheckAllChange,
        handleSessionCheckChange,
        closeBatchOperationWithoutReload,
    }
}

