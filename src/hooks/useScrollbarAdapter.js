export default function useScrollbarAdapter(scrollRef) {
    const getScrollTopFromEvent = (event) => {
        if (typeof event?.scrollTop === 'number') return event.scrollTop
        return event?.target?.scrollTop ?? 0
    }

    const setScrollTop = (scrollTop) => {
        if (typeof scrollRef.value?.setScrollTop === 'function') {
            scrollRef.value.setScrollTop(scrollTop)
            return
        }

        const wrapRef = scrollRef.value?.wrapRef
        if (wrapRef) {
            wrapRef.scrollTop = scrollTop
            return
        }

        if (scrollRef.value) {
            scrollRef.value.scrollTop = scrollTop
        }
    }

    const getScrollHeight = () => {
        return scrollRef.value?.wrapRef?.scrollHeight ?? scrollRef.value?.scrollHeight ?? 0
    }

    const getScrollElement = () => {
        return scrollRef.value?.wrapRef ?? scrollRef.value ?? null
    }

    return {
        getScrollTopFromEvent,
        setScrollTop,
        getScrollHeight,
        getScrollElement,
    }
}

