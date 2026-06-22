export const CUSTOMER_LOGIN_REDIRECT_FLAG = 'customer-login-default-route-pending'
export const TENANT_ACCOUNT_PERSIST_KEY = 'tenantAccountStore'
export const SESSION_PERSIST_KEY = 'sessionStore'
export const NAV_PERSIST_KEY = 'navbarStore'
export const TICKET_PERSIST_KEY = 'ticketStore'
export const TRANSLATE_PERSIST_KEY = 'translateStore'

export const removePersistedAuthState = () => {
	window.sessionStorage.removeItem(TENANT_ACCOUNT_PERSIST_KEY)
	window.sessionStorage.removeItem(SESSION_PERSIST_KEY)
	window.sessionStorage.removeItem(NAV_PERSIST_KEY)
	window.sessionStorage.removeItem(TICKET_PERSIST_KEY)
	window.sessionStorage.removeItem(TRANSLATE_PERSIST_KEY)
	window.sessionStorage.removeItem(CUSTOMER_LOGIN_REDIRECT_FLAG)
}

