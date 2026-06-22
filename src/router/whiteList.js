export const whiteList = [
    '/login',
    '/guide',
    '/robots',
    '/authSuccess',
    '/privacyPolicy',
    '/userServiceAgreement',
    '/statisticsDetail'
]

const whiteListSet = new Set(whiteList)

export const normalizeAppPath = (path = '/') => {
    const normalizedPath = String(path || '/').replace(/^\/ms(?=\/|$)/, '') || '/'
    return normalizedPath.endsWith('/') && normalizedPath !== '/'
        ? normalizedPath.slice(0, -1)
        : normalizedPath
}

export const isWhiteListPath = (path) => whiteListSet.has(normalizeAppPath(path))

