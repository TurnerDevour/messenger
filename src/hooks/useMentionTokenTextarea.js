import {nextTick, onBeforeUnmount, ref} from 'vue'

export default function useMentionTokenTextarea(getItemByIndex, options = {}) {
  const {
    token = '@对方昵称',
    onValueChange = () => {},
  } = options

  const textInputRefs = ref([])
  const textHighlightRefs = ref([])
  const textCompositionState = ref([])
  const textareaScrollCleanupMap = new Map()

  const escapeHtml = (value = '') => value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')

  const getMentionHighlightHtml = (value = '') => {
    if (!value) {
      return ''
    }

    return value
        .split(token)
        .map(segment => escapeHtml(segment))
        .join(`<span class="welcome-mention-token">${escapeHtml(token)}</span>`)
  }

  const getTextareaElement = (index) => {
    const inputInstance = textInputRefs.value[index]
    return inputInstance?.textarea || inputInstance?.$el?.querySelector('textarea') || null
  }

  const syncTextHighlightScroll = (index) => {
    const textarea = getTextareaElement(index)
    const highlight = textHighlightRefs.value[index]
    if (!textarea || !highlight) {
      return
    }

    highlight.scrollTop = textarea.scrollTop
    highlight.scrollLeft = textarea.scrollLeft
  }

  const setTextHighlightRef = (el, index) => {
    textHighlightRefs.value[index] = el || null
  }

  const setTextareaCursor = (index, position) => {
    nextTick(() => {
      const textarea = getTextareaElement(index)
      if (!textarea) {
        return
      }

      textarea.focus()
      textarea.setSelectionRange(position, position)
      syncTextHighlightScroll(index)
    })
  }

  const findMentionRange = (text = '', cursor) => {
    if (!text?.includes(token)) {
      return null
    }

    let start = text.indexOf(token)
    while (start !== -1) {
      const end = start + token.length
      if (cursor >= start && cursor <= end) {
        return {start, end}
      }
      start = text.indexOf(token, start + token.length)
    }

    return null
  }

  const getMentionRanges = (text = '') => {
    if (!text?.includes(token)) {
      return []
    }

    const ranges = []
    let start = text.indexOf(token)
    while (start !== -1) {
      ranges.push({start, end: start + token.length})
      start = text.indexOf(token, start + token.length)
    }

    return ranges
  }

  const normalizeSelectionRange = (text = '', start = 0, end = start) => {
    let normalizedStart = start
    let normalizedEnd = end

    getMentionRanges(text).forEach((range) => {
      const isOverlap = normalizedStart < range.end && normalizedEnd > range.start
      if (isOverlap) {
        normalizedStart = Math.min(normalizedStart, range.start)
        normalizedEnd = Math.max(normalizedEnd, range.end)
      }
    })

    return {
      start: normalizedStart,
      end: normalizedEnd,
    }
  }

  const notifyValueChange = () => {
    onValueChange()
  }

  const removeMentionRange = (item, range, index, cursorPosition = range.start) => {
    item.contentText = `${item.contentText.slice(0, range.start)}${item.contentText.slice(range.end)}`
    notifyValueChange()
    setTextareaCursor(index, cursorPosition)
  }

  const insertMentionToken = (item, index) => {
    const textarea = getTextareaElement(index)
    if (!textarea) {
      item.contentText += token
      notifyValueChange()
      return
    }

    const selectionStart = textarea.selectionStart ?? 0
    const selectionEnd = textarea.selectionEnd ?? selectionStart
    const {start, end} = normalizeSelectionRange(item.contentText, selectionStart, selectionEnd)
    item.contentText = `${item.contentText.slice(0, start)}${token}${item.contentText.slice(end)}`
    notifyValueChange()
    setTextareaCursor(index, start + token.length)
  }

  const insertMentionTokenAtCursor = (index) => {
    const item = getItemByIndex?.(index)
    if (!item || item.contentType !== 'text') {
      return
    }

    insertMentionToken(item, index)
  }

  const replaceAtTriggerBeforeCursor = (item, index) => {
    const textarea = getTextareaElement(index)
    if (!textarea) {
      return false
    }

    const selectionStart = textarea.selectionStart ?? 0
    const selectionEnd = textarea.selectionEnd ?? selectionStart
    if (selectionStart !== selectionEnd || selectionStart <= 0) {
      return false
    }

    const triggerChar = item.contentText?.[selectionStart - 1]
    if (!['@', '＠'].includes(triggerChar)) {
      return false
    }

    const replaceStart = selectionStart - 1
    item.contentText = `${item.contentText.slice(0, replaceStart)}${token}${item.contentText.slice(selectionStart)}`
    notifyValueChange()
    setTextareaCursor(index, replaceStart + token.length)
    return true
  }

  const handleContentTextBeforeInput = (event, index) => {
    if (event.defaultPrevented || event.inputType !== 'insertText' || event.data !== '@') {
      return
    }

    const item = getItemByIndex?.(index)
    if (!item || item.contentType !== 'text') {
      return
    }

    event.preventDefault()
    insertMentionToken(item, index)
  }

  const setTextInputRef = (el, index) => {
    const cleanup = textareaScrollCleanupMap.get(index)
    if (cleanup) {
      cleanup()
      textareaScrollCleanupMap.delete(index)
    }

    textInputRefs.value[index] = el || null

    if (!el) {
      return
    }

    nextTick(() => {
      const textarea = getTextareaElement(index)
      if (!textarea) {
        return
      }

      const handleScroll = () => syncTextHighlightScroll(index)
      const handleBeforeInput = (event) => handleContentTextBeforeInput(event, index)
      textarea.addEventListener('scroll', handleScroll)
      textarea.addEventListener('beforeinput', handleBeforeInput)
      textareaScrollCleanupMap.set(index, () => {
        textarea.removeEventListener('scroll', handleScroll)
        textarea.removeEventListener('beforeinput', handleBeforeInput)
      })
      syncTextHighlightScroll(index)
    })
  }

  const handleContentTextInput = (item, index) => {
    if (replaceAtTriggerBeforeCursor(item, index)) {
      return
    }

    notifyValueChange()
    nextTick(() => {
      syncTextHighlightScroll(index)
    })
  }

  const handleContentTextCompositionStart = (index) => {
    textCompositionState.value[index] = true
  }

  const handleContentTextCompositionEnd = (index) => {
    textCompositionState.value[index] = false
    nextTick(() => {
      syncTextHighlightScroll(index)
    })
  }

  const handleContentTextKeydown = (event, item, index) => {
    if (event.isComposing || textCompositionState.value[index]) {
      return
    }

    const textarea = getTextareaElement(index)
    if (!textarea) {
      return
    }

    const selectionStart = textarea.selectionStart ?? 0
    const selectionEnd = textarea.selectionEnd ?? selectionStart
    const hasSelection = selectionStart !== selectionEnd

    if (hasSelection) {
      const normalizedRange = normalizeSelectionRange(item.contentText, selectionStart, selectionEnd)
      if (normalizedRange.start !== selectionStart || normalizedRange.end !== selectionEnd) {
        nextTick(() => {
          textarea.setSelectionRange(normalizedRange.start, normalizedRange.end)
        })
      }
    }

    if (event.key === 'Backspace' && !hasSelection) {
      const mentionRange = findMentionRange(item.contentText, selectionStart)
      if (mentionRange && selectionStart > mentionRange.start) {
        event.preventDefault()
        removeMentionRange(item, mentionRange, index)
      }
      return
    }

    if (event.key === 'Delete' && !hasSelection) {
      const mentionRange = findMentionRange(item.contentText, selectionStart)
      if (mentionRange && selectionStart < mentionRange.end) {
        event.preventDefault()
        removeMentionRange(item, mentionRange, index)
      }
      return
    }

    if (!hasSelection && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const mentionRange = findMentionRange(item.contentText, selectionStart)
      if (mentionRange && selectionStart > mentionRange.start && selectionStart < mentionRange.end) {
        event.preventDefault()
        setTextareaCursor(index, mentionRange.end)
      }
    }
  }

  onBeforeUnmount(() => {
    textareaScrollCleanupMap.forEach(cleanup => cleanup())
    textareaScrollCleanupMap.clear()
  })

  return {
    getMentionHighlightHtml,
    setTextHighlightRef,
    setTextInputRef,
    insertMentionTokenAtCursor,
    handleContentTextInput,
    handleContentTextCompositionStart,
    handleContentTextCompositionEnd,
    handleContentTextKeydown,
  }
}

