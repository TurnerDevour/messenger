import router from "@/router/index.js";
import pinia from "@/store/index.js";
import {useTenantAccountStore} from '@/store/modules/useTenantAccountStore.js'
import {useNavStore} from "@/store/modules/useNavStore.js";
import {useTranslateStore} from "@/store/modules/useTranslateStore.js";
import {isWhiteListPath} from "@/router/whiteList.js";
import {isSpecialUserModeUser} from "@/hooks/useSpecialUserMode.js";
import {hasRoutePermission} from "@/utils/routePermission.js";

const CUSTOMER_LOGIN_REDIRECT_FLAG = 'customer-login-default-route-pending'

const isCustomerServiceRoute = (to) => (to.matched || []).some((r) => r.name === "customerService" || r.meta?.isCustomer);

const isAllowedCustomerMenuRoute = (routeRecord, userInfo) => hasRoutePermission(routeRecord, userInfo);

const getCustomerServiceRouteConfig = () => router.options.routes.find((route) => route.name === "customerService");

const isVisibleCustomerLevel1Route = (routeRecord, userInfo) => {
    if (!routeRecord?.meta) return false;
    if (routeRecord.meta.level !== 1 || !routeRecord.meta.showMenu) return false;
    if (!routeRecord.meta.roles?.includes(userInfo?.roleId)) return false;

    if (routeRecord.name === "myAccount") {
        return hasRoutePermission(routeRecord, userInfo);
    }

    return true;
};

const getVisibleCustomerLevel1Routes = (userInfo) => {
    const csRoute = getCustomerServiceRouteConfig();
    return (csRoute?.children || []).filter((route) => isVisibleCustomerLevel1Route(route, userInfo));
};

const pickFirstAllowedMenuPath = (level1Record, userInfo) => {
    if (!level1Record) return null;

    const children = (level1Record.children || []).filter((route) => route.meta?.showMenu);
    for (const route of children) {
        if (isAllowedCustomerMenuRoute(route, userInfo)) return route.path;
    }

    return level1Record.path || null;
};

const getPreferredCustomerEntryPath = (userInfo) => {
    const visibleLevel1Routes = getVisibleCustomerLevel1Routes(userInfo);

    if (isSpecialUserModeUser(userInfo?.id)) {
        const myAccountRoute = visibleLevel1Routes.find((route) => route.name === "myAccount");
        const myAccountPath = pickFirstAllowedMenuPath(myAccountRoute, userInfo);
        if (myAccountPath) return myAccountPath;
    }

    for (const route of visibleLevel1Routes) {
        const path = pickFirstAllowedMenuPath(route, userInfo);
        if (path) return path;
    }

    return "/home";
};

const syncCustomerNavTabIndex = (to, userInfo, navStore) => {
    const visibleLevel1Routes = getVisibleCustomerLevel1Routes(userInfo);
    const currentLevel1 = (to.matched || []).find((route) => route.meta?.level === 1);
    const currentIndex = visibleLevel1Routes.findIndex((route) => route.name === currentLevel1?.name);

    if (currentIndex !== -1) {
        navStore.tabIndex = currentIndex;
        return;
    }

    const fallbackPath = getPreferredCustomerEntryPath(userInfo);
    const fallbackLevel1 = visibleLevel1Routes.find((route) => pickFirstAllowedMenuPath(route, userInfo) === fallbackPath);
    const fallbackIndex = visibleLevel1Routes.findIndex((route) => route.name === fallbackLevel1?.name);

    if (fallbackIndex !== -1) {
        navStore.tabIndex = fallbackIndex;
    }
};

const getCustomerServiceRootRecord = (to) => (to.matched || []).find((r) => r.name === "customerService");

const findNearestAllowedMenuPath = (to, userInfo) => {
    const cs = getCustomerServiceRootRecord(to);
    if (!cs) return "/home";

    const matched = to.matched || [];
    const currentLevel1 = matched.find((r) => r.meta?.level === 1);

    const pickFirstAllowedFromLevel1 = (level1Record) => {
        const children = (level1Record?.children || []).filter((r) => r.meta?.showMenu);
        for (const r of children) {
            if (isAllowedCustomerMenuRoute(r, userInfo)) return r.path;
        }
        return null;
    };

    const inGroup = pickFirstAllowedFromLevel1(currentLevel1);
    if (inGroup) return inGroup;

    const level1Groups = (cs.children || []).filter((r) => r.meta?.level === 1 && r.meta?.showMenu);
    for (const g of level1Groups) {
        const p = pickFirstAllowedFromLevel1(g);
        if (p) return p;
    }

    return "/home";
};

// 路由守卫
router.beforeEach(async (to, from, next) => {
    const tenantAccountStore = useTenantAccountStore(pinia)
    const navStore = useNavStore(pinia)
    const translateStore = useTranslateStore(pinia)
    const {userInfo} = tenantAccountStore
    const token = tenantAccountStore.token
    const roleId = userInfo?.roleId

    if (!token) {
        return isWhiteListPath(to.path) ? next() : next(`/login`)
    }

    if (userInfo?.permCs !== 1 && isWhiteListPath(to.path)) {
        return next()
    }

    const isAdminRoute = to.matched.some(r => r.meta?.isAdmin)
    const isCustomerRoute = to.matched.some(r => r.meta?.isCustomer)

    // permCs === 1 且 roleId 不在 [1,2] 时，禁止访问管理台
    if (userInfo?.permCs === 1 && ![1, 2].includes(roleId) && isAdminRoute) {
        const redirectPath = getPreferredCustomerEntryPath(userInfo)
        return next(redirectPath)
    }

    // permCs !== 1 且 roleId 在 [1,2,3] 时，禁止访问客服台
    if (userInfo?.permCs !== 1 && [1, 2, 3].includes(roleId) && isCustomerRoute) {
        return next(`/admin`)
    }

    if (to.path === `/login`) {
        return next(`/home`)
    }

    await translateStore.initSupportedLanguages()

    if (isCustomerServiceRoute(to)) {
        const preferredCustomerEntryPath = getPreferredCustomerEntryPath(userInfo);
        const hasPendingCustomerLoginRedirect = window.sessionStorage.getItem(CUSTOMER_LOGIN_REDIRECT_FLAG) === '1';

        if (isSpecialUserModeUser(userInfo?.id) && to.path === `/home` && hasPendingCustomerLoginRedirect) {
            window.sessionStorage.removeItem(CUSTOMER_LOGIN_REDIRECT_FLAG);

            if (preferredCustomerEntryPath !== `/home`) {
                syncCustomerNavTabIndex({
                    ...to,
                    matched: (router.resolve(preferredCustomerEntryPath).matched || [])
                }, userInfo, navStore);
                return next(preferredCustomerEntryPath);
            }
        }

        const targetRecord = to.matched?.[to.matched.length - 1];
        const allowed = isAllowedCustomerMenuRoute(targetRecord, userInfo);

        if (!allowed) {
            const redirectPath = findNearestAllowedMenuPath(to, userInfo);
            if (redirectPath === to.path) return next(`/home`);
            return next(redirectPath);
        }

        syncCustomerNavTabIndex(to, userInfo, navStore);
    }

    next()
});
