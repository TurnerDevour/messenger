import {isRef, nextTick, onMounted, onUnmounted, ref, watch} from 'vue'

export default function useAvailableHeight(viewportHeight, watchSources = [], options = {}) {
  const {
    containerRef,
    observeRefs = [],
    bottomRefs = [],
    minHeight = 120,
    offset = 24,
    settleDelay = 320,
  } = options

  const availableHeight = ref(minHeight)
  let resizeObserver = null
  let settleRefreshTimer = null

  const getDomElement = (target) => {
    const resolvedTarget = isRef(target) ? target.value : target
    return resolvedTarget?.$el || resolvedTarget
  }

  const resolveViewportHeight = () => {
    return viewportHeight?.value
      || window.visualViewport?.height
      || window.innerHeight
      || document.documentElement?.clientHeight
      || 0
  }

  const updateAvailableHeight = async () => {
    await nextTick()

    const containerEl = getDomElement(containerRef)
    if (!containerEl) {
      availableHeight.value = minHeight
      return
    }

    const bottomHeight = bottomRefs.reduce((total, target) => {
      const element = getDomElement(target)
      return total + (element?.offsetHeight || 0)
    }, 0)

    const containerTop = containerEl.getBoundingClientRect().top
    const nextHeight = Math.floor(resolveViewportHeight() - containerTop - bottomHeight - offset)

    availableHeight.value = Math.max(nextHeight, minHeight)
  }

  const initResizeObserver = () => {
    if (typeof ResizeObserver === 'undefined') {
      return
    }

    resizeObserver?.disconnect()
    resizeObserver = new ResizeObserver(() => {
      updateAvailableHeight()
    })

    const targets = [containerRef, ...observeRefs, ...bottomRefs]
    targets.forEach((target) => {
      const element = getDomElement(target)
      if (element) {
        resizeObserver.observe(element)
      }
    })
  }

  const refreshAvailableHeight = async () => {
    await nextTick()
    initResizeObserver()
    await updateAvailableHeight()

    clearTimeout(settleRefreshTimer)
    if (settleDelay > 0) {
      settleRefreshTimer = setTimeout(() => {
        updateAvailableHeight()
      }, settleDelay)
    }
  }

  watch([viewportHeight, ...watchSources], () => {
    refreshAvailableHeight()
  }, {flush: 'post'})

  onMounted(() => {
    refreshAvailableHeight()
  })

  onUnmounted(() => {
    clearTimeout(settleRefreshTimer)
    resizeObserver?.disconnect()
  })

  return {
    availableHeight,
    updateAvailableHeight,
    refreshAvailableHeight,
  }
}

