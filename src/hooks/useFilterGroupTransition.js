export default function useFilterGroupTransition(onTransitionEnd) {
  const applyStaggerDelay = (el) => {
    const items = Array.from(el.querySelectorAll('.el-form-item'))
    items.forEach((item, index) => {
      item.style.setProperty('--filter-stagger-delay', `${index * 60}ms`)
    })
  }

  const resetGroupStyle = (el) => {
    el.style.height = ''
    el.style.opacity = ''
  }

  const handleAdvancedFiltersBeforeEnter = (el) => {
    applyStaggerDelay(el)
    el.style.height = '0px'
    el.style.opacity = '0'
  }

  const handleAdvancedFiltersEnter = (el) => {
    applyStaggerDelay(el)
    void el.offsetHeight
    requestAnimationFrame(() => {
      el.style.height = `${el.scrollHeight}px`
      el.style.opacity = '1'
    })
  }

  const handleAdvancedFiltersAfterEnter = (el) => {
    resetGroupStyle(el)
    onTransitionEnd?.()
  }

  const handleAdvancedFiltersBeforeLeave = (el) => {
    applyStaggerDelay(el)
    el.style.height = `${el.scrollHeight}px`
    el.style.opacity = '1'
  }

  const handleAdvancedFiltersLeave = (el) => {
    void el.offsetHeight
    requestAnimationFrame(() => {
      el.style.height = '0px'
      el.style.opacity = '0'
    })
  }

  const handleAdvancedFiltersAfterLeave = (el) => {
    resetGroupStyle(el)
    onTransitionEnd?.()
  }

  return {
    handleAdvancedFiltersBeforeEnter,
    handleAdvancedFiltersEnter,
    handleAdvancedFiltersAfterEnter,
    handleAdvancedFiltersBeforeLeave,
    handleAdvancedFiltersLeave,
    handleAdvancedFiltersAfterLeave,
  }
}

