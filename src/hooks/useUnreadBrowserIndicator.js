import {onBeforeUnmount, watch} from 'vue'

const BASE_TITLE = '大麦Msg客服系统'

const getUnreadTitle = (count) => `您有 ${count} 条未读消息 - ${BASE_TITLE}`

const getResolvedHref = (href) => {
    if (!href) return ''
    return new URL(href, window.location.href).href
}

const findFaviconLink = () => {
    return document.querySelector('link[rel~="icon"]') || document.querySelector('link[rel="shortcut icon"]')
}

const ensureFaviconLink = () => {
    const existingLink = findFaviconLink()
    if (existingLink) return existingLink

    const link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
    return link
}

const loadImage = (src) => {
    return new Promise((resolve) => {
        if (!src) {
            resolve(null)
            return
        }

        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = src
    })
}

export function useUnreadBrowserIndicator(unreadCountRef, shouldShowDotRef = null) {
    const faviconLink = ensureFaviconLink()
    const originalFaviconHref = getResolvedHref(faviconLink.getAttribute('href') || faviconLink.href)
    const originalFaviconType = faviconLink.getAttribute('type') || 'image/svg+xml'
    let baseFaviconImagePromise = null
    let faviconRenderVersion = 0
    let titleScrollTimer = null
    let titleFlashTimer = null
    let currentTitleText = ''
    let isTemporaryTitleActive = false
    let latestIndicatorState = {
        count: 0,
        shouldShowDot: false,
    }

    const getBaseFaviconImage = () => {
        if (!baseFaviconImagePromise) {
            baseFaviconImagePromise = loadImage(originalFaviconHref)
        }
        return baseFaviconImagePromise
    }

    const restoreFavicon = () => {
        const link = ensureFaviconLink()
        if (originalFaviconType) {
            link.type = originalFaviconType
        }
        if (originalFaviconHref) {
            link.href = originalFaviconHref
        }
    }

    const stopTitleScroll = (nextTitle = BASE_TITLE) => {
        if (titleScrollTimer) {
            clearInterval(titleScrollTimer)
            titleScrollTimer = null
        }
        currentTitleText = ''
        document.title = nextTitle
    }

    const startTitleScroll = (title) => {
        if (!title) {
            stopTitleScroll(BASE_TITLE)
            return
        }

        if (title === currentTitleText && titleScrollTimer) {
            return
        }

        stopTitleScroll(title)
        currentTitleText = title

        const scrollText = `${title}   `
        let index = 0

        titleScrollTimer = window.setInterval(() => {
            index = (index + 1) % scrollText.length
            document.title = `${scrollText.slice(index)}${scrollText.slice(0, index)}`
        }, 300)
    }

    const clearTemporaryTitle = () => {
        if (titleFlashTimer) {
            clearTimeout(titleFlashTimer)
            titleFlashTimer = null
        }
        isTemporaryTitleActive = false
    }

    const applyDocumentTitle = (count) => {
        const normalizedCount = Number(count) || 0
        if (normalizedCount > 0) {
            startTitleScroll(getUnreadTitle(normalizedCount))
        } else {
            stopTitleScroll(BASE_TITLE)
        }
    }

    const showTemporaryTitle = (title, duration = 3000) => {
        if (!title) return

        clearTemporaryTitle()
        isTemporaryTitleActive = true
        stopTitleScroll(title)

        titleFlashTimer = window.setTimeout(() => {
            clearTemporaryTitle()
            applyDocumentTitle(latestIndicatorState.count)
        }, duration)
    }

    const renderUnreadFavicon = async () => {
        const currentVersion = ++faviconRenderVersion
        const img = await getBaseFaviconImage()
        if (currentVersion !== faviconRenderVersion) return

        const canvas = document.createElement('canvas')
        const size = 64
        canvas.width = size
        canvas.height = size

        const ctx = canvas.getContext('2d')
        if (!ctx) return

        if (img) {
            ctx.drawImage(img, 0, 0, size, size)
        }

        const dotX = size - 14
        const dotY = 14

        ctx.beginPath()
        ctx.fillStyle = '#ffffff'
        ctx.arc(dotX, dotY, 11, 0, Math.PI * 2)
        ctx.fill()

        ctx.beginPath()
        ctx.fillStyle = '#ff4d4f'
        ctx.arc(dotX, dotY, 8, 0, Math.PI * 2)
        ctx.fill()

        const link = ensureFaviconLink()
        link.type = 'image/png'
        link.href = canvas.toDataURL('image/png')
    }

    const syncBrowserIndicator = (count, shouldShowDot = false) => {
        const normalizedCount = Number(count) || 0
        latestIndicatorState = {
            count: normalizedCount,
            shouldShowDot,
        }

        if (!isTemporaryTitleActive) {
            applyDocumentTitle(normalizedCount)
        }

        if (shouldShowDot) {
            renderUnreadFavicon()
            return
        }

        faviconRenderVersion += 1
        restoreFavicon()
    }

    const stopWatch = watch(
        () => ({
            count: Number(unreadCountRef?.value) || 0,
            shouldShowDot: Boolean(shouldShowDotRef?.value),
        }),
        ({count, shouldShowDot}) => {
            syncBrowserIndicator(count, shouldShowDot)
        },
        {immediate: true}
    )

    onBeforeUnmount(() => {
        stopWatch()
        faviconRenderVersion += 1
        clearTemporaryTitle()
        stopTitleScroll(BASE_TITLE)
        restoreFavicon()
    })

    return {
        baseTitle: BASE_TITLE,
        syncBrowserIndicator,
        showTemporaryTitle,
    }
}
