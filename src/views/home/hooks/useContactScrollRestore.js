import {nextTick, ref} from 'vue'

export function useContactScrollRestore(scrollableRef) {
    const pendingScrollTop = ref(null)

    const getScrollTop = () => {
        if (typeof scrollableRef.value?.getScrollTop === 'function') {
            return scrollableRef.value.getScrollTop()
        }

        return scrollableRef.value?.wrapRef?.scrollTop ?? 0
    }

    const markScrollForRestore = () => {
        pendingScrollTop.value = getScrollTop()
    }

    const restoreScrollIfNeeded = () => {
        if (pendingScrollTop.value == null) return

        const scrollTop = pendingScrollTop.value
        pendingScrollTop.value = null

        nextTick(() => {
            requestAnimationFrame(() => {
                if (typeof scrollableRef.value?.setScrollTop === 'function') {
                    scrollableRef.value.setScrollTop(scrollTop)
                    return
                }

                const wrapRef = scrollableRef.value?.wrapRef
                if (wrapRef) {
                    wrapRef.scrollTop = scrollTop
                }
            })
        })
    }

    return {
        getScrollTop,
        markScrollForRestore,
        restoreScrollIfNeeded,
    }
}

