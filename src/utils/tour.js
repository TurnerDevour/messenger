const DEFAULT_TOUR_IDENTIFIER = 'default'

export const getScopedTourStorageKey = (tourKey, identifier) => {
    const normalizedIdentifier = identifier ?? DEFAULT_TOUR_IDENTIFIER
    return `${tourKey}_${normalizedIdentifier}`
}

export const getTenantTourStorageKey = (tourKey, tenantAccountStore) => {
    const identifier = tenantAccountStore?.userInfo?.id ?? tenantAccountStore?.accountName ?? DEFAULT_TOUR_IDENTIFIER
    return getScopedTourStorageKey(tourKey, identifier)
}

