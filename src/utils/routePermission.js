export const hasRoutePermission = (routeRecord, userInfo) => {
    const permission = routeRecord?.meta?.permission;

    if (!permission) return true;

    if (Array.isArray(permission)) {
        return permission.every((key) => userInfo?.[key] === 1);
    }

    return userInfo?.[permission] === 1;
};

