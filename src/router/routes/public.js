const publicRoutes = [
    {
        path: '/login',
        name: 'login',
        component: () => import('@/views/login/Login.vue')
    },
    {
        path: '/userServiceAgreement',
        name: 'userServiceAgreement',
        component: () => import('@/views/agreement/UserServiceAgreement.vue')
    },
    {
        path: '/privacyPolicy',
        name: 'privacyPolicy',
        component: () => import('@/views/agreement/PrivacyPolicy.vue')
    },
    {
        path: '/authSuccess',
        name: 'authSuccess',
        component: () => import('@/views/accountIntegration/authSuccess/AuthSuccess.vue')
    },
    {
        path: '/statisticsDetail',
        name: 'statisticsDetail',
        component: () => import('@/views/statistics/workOrder/StatisticsDetail.vue'),
    },
    {
        path: '/guide',
        name: 'guide',
        component: () => {
            window.location.href = '/ms/guide.pdf'
            return null
        }
    },
    {
        path: '/robots',
        name: 'robots',
        component: () => {
            window.location.href = '/ms/robots.txt'
            return null
        }
    }
]

export default publicRoutes
