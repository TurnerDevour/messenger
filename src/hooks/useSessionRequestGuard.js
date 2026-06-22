export default function useSessionRequestGuard(sessionStore) {
    const scopeVersionMap = new Map()

    const nextScopeVersion = (scope) => {
        const nextVersion = (scopeVersionMap.get(scope) || 0) + 1
        scopeVersionMap.set(scope, nextVersion)
        return nextVersion
    }

    const begin = (scope) => {
        const snapshot = sessionStore.createSessionSnapshot()
        const version = nextScopeVersion(scope)

        return {
            hasSession: !!snapshot?.key,
            snapshot,
            isCurrent: () => {
                return scopeVersionMap.get(scope) === version && sessionStore.isSessionSnapshotCurrent(snapshot)
            }
        }
    }

    const invalidate = (scope) => {
        nextScopeVersion(scope)
    }

    return {
        begin,
        invalidate
    }
}

