export const getAuthRedirectUri = () => new URL('/ms/authSuccess', window.location.origin).toString()

export const normalizeAuthUrl = (authUrl, redirectUri = getAuthRedirectUri()) => {
    if (!authUrl) {
        return authUrl
    }

    try {
        const url = new URL(authUrl)
        url.searchParams.set('redirect_uri', redirectUri)

        if (url.searchParams.has('redirectUri')) {
            url.searchParams.set('redirectUri', redirectUri)
        }

        return url.toString()
    } catch (error) {
        return authUrl
    }
}

