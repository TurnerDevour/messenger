const customerServiceRoute = {
    path: '/customerService',
    name: 'customerService',
    meta: {
        showMenu: false,
        isCustomer: true,
        roles: [1, 2, 3]
    },
    component: () => import('@/layout/customerService/customerServiceLayout.vue'),
    redirect: '/home',
    children: [
        {
            path: '/home',
            name: 'home',
            component: () => import('@/views/home/Home.vue'),
            meta: {
                title: '会话',
                titleEn: 'Chat',
                level: 1,
                icon: 'session',
                showMenu: true,
                isCustomer: true,
                roles: [1, 2, 3]
            }
        },
        {
            path: '/marketing',
            name: 'marketing',
            redirect: '/marketingCustomerList',
            meta: {
                title: '客户营销',
                titleEn: 'Customers',
                level: 1,
                icon: 'clock',
                showMenu: true,
                isCustomer: true,
                roles: [1, 2, 3]
            },
            children: [
                {
                    path: '/marketingCustomerList',
                    name: 'marketingCustomerList',
                    component: () => import('@/views/marketing/customerList/CustomerList.vue'),
                    meta: {
                        title: '客户列表',
                        level: 2,
                        icon: '',
                        showMenu: true,
                        isCustomer: true,
                        roles: [1, 2, 3],
                        permission: 'permChannelUsersCus',
                    }
                },
                {
                    path: '/claimConversation',
                    name: 'claimConversation',
                    component: () => import('@/views/marketing/claimConversation/ClaimConversation.vue'),
                    meta: {
                        title: '领取会话',
                        level: 2,
                        icon: '',
                        showMenu: true,
                        isCustomer: true,
                        roles: [1, 2, 3],
                        permission: 'permClaimSession',
                    }
                },
                {
                    path: '/massTask',
                    name: 'massTask',
                    component: () => import('@/views/marketing/massSendAndCircularPlan/CircularPlanAndMassSend.vue'),
                    meta: {
                        title: '群发任务',
                        level: 2,
                        icon: '',
                        showMenu: true,
                        keepAlive: true,
                        isCustomer: true,
                        roles: [1, 2, 3],
                        permission: 'permMass',
                    },
                },
                {
                    path: '/massTask/create',
                    name: 'massTaskCreate',
                    component: () => import('@/views/marketing/massSendAndCircularPlan/massSendManagement/components/MassSendCreateAndUpdate.vue'),
                    meta: {
                        title: '创建群发任务',
                        icon: '',
                        showMenu: false,
                        activeMenu: '/massTask',
                        isCustomer: true,
                        roles: [1, 2, 3],
                        breadcrumbs: [
                            {name: 'massTask', path: '/massTask', title: '群发任务'},
                            {name: 'massTaskCreate', path: '/massTask/create', title: '创建群发任务'}
                        ]
                    }
                },
                {
                    path: '/massTask/edit',
                    name: 'massTaskEdit',
                    component: () => import('@/views/marketing/massSendAndCircularPlan/massSendManagement/components/MassSendCreateAndUpdate.vue'),
                    meta: {
                        title: '编辑群发任务',
                        icon: '',
                        showMenu: false,
                        activeMenu: '/massTask',
                        isCustomer: true,
                        roles: [1, 2, 3],
                        breadcrumbs: [
                            {name: 'massTask', path: '/massTask', title: '群发任务'},
                            {name: 'massTaskEdit', path: '/massTask/edit', title: '编辑群发任务'}
                        ]
                    }
                },
                {
                    path: '/massTask/detail',
                    name: 'massTaskDetail',
                    component: () => import('@/views/marketing/massSendAndCircularPlan/massSendManagement/components/MassSendDetail.vue'),
                    meta: {
                        title: '群发任务详情',
                        icon: '',
                        showMenu: false,
                        activeMenu: '/massTask',
                        isCustomer: true,
                        roles: [1, 2, 3],
                        breadcrumbs: [
                            {name: 'massTask', path: '/massTask', title: '群发任务'},
                            {name: 'massTaskDetail', path: '/massTask/detail', title: '群发任务详情'}
                        ]
                    }
                },
                {
                    path: '/circularPlanTask/create',
                    name: 'circularPlanTaskCreate',
                    component: () => import('@/views/marketing/massSendAndCircularPlan/circularPlan/components/AddCircularPlanTask.vue'),
                    meta: {
                        title: '创建循环计划任务',
                        icon: '',
                        showMenu: false,
                        activeMenu: '/massTask',
                        isCustomer: true,
                        roles: [1, 2, 3],
                        breadcrumbs: [
                            {name: 'massTask', path: '/massTask', title: '群发任务'},
                            {name: 'circularPlanTaskCreate', path: '/circularPlanTask/create', title: '创建循环计划任务'}
                        ]
                    }
                },
                {
                    path: '/marketingMassTemplate',
                    name: 'marketingMassTemplate',
                    component: () => import('@/views/marketing/massSendTemplate/MassSendTemplate.vue'),
                    meta: {
                        title: '群发模板管理',
                        level: 2,
                        icon: '',
                        showMenu: true,
                        isCustomer: true,
                        roles: [1, 2, 3],
                        permission: 'permTemplate',
                    }
                },
                {
                    path: '/tagMaintenance',
                    name: 'tagMaintenance',
                    component: () => import('@/views/marketing/tagMaintenance/TagMaintenance.vue'),
                    meta: {
                        title: '标签维护',
                        level: 2,
                        icon: '',
                        showMenu: true,
                        isCustomer: true,
                        roles: [1, 2, 3],
                        permission: 'permAuthorizedLogin',
                    }
                },
            ]
        },
        {
            path: '/myAccount',
            name: 'myAccount',
            redirect: '/fbAccountIntegration',
            meta: {
                title: '我的账号',
                titleEn: 'Integrations',
                level: 1,
                icon: 'user-linear',
                showMenu: true,
                isCustomer: true,
                roles: [1, 2, 3],
                permission: 'permAuthorizedLogin'
            },
            children: [
                {
                    path: '/fbAccountIntegration',
                    name: 'fbAccountIntegration',
                    component: () => import('@/views/myAccount/messengerAccount/MessengerAccount.vue'),
                    meta: {
                        title: 'Facebook账号集成', //Facebook账号集成
                        icon: '',
                        level: 2,
                        showMenu: true,
                        isCustomer: true,
                        roles: [1, 2, 3],
                    }
                },
            ]
        },
        {
            path: '/setting',
            name: 'setting',
            redirect: '/preferenceSetting',
            meta: {
                title: '设置',
                titleEn: 'Settings',
                level: 1,
                icon: 'setting',
                showMenu: true,
                isCustomer: true,
                roles: [1, 2, 3]
            },
            children: [
                {
                    path: '/preferenceSetting',
                    name: 'preferenceSetting',
                    component: () => import('@/views/setting/preferenceSetting/PreferenceSetting.vue'),
                    meta: {
                        title: '偏好设置',
                        level: 2,
                        icon: '',
                        showMenu: true,
                        isCustomer: true,
                        roles: [1, 2, 3]
                    },
                }
            ]
        }
    ]
}

export default customerServiceRoute
