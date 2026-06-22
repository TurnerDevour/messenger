const adminRoute = {
    path: '/admin',
    name: 'admin',
    meta: {
        title: '首页', // 首页
        icon: '',
        showMenu: false,
        isAdmin: true,
        roles: [1, 2]
    },
    component: () => import('@/layout/admin/adminLayout.vue'),
    redirect: '/accountIntegration',
    children: [
        {
            path: '/accountIntegration',
            name: 'accountIntegration',
            redirect: '/messengerAccount',
            meta: {
                title: '账号集成', // 账号集成
                icon: 'DataAnalysis',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2]
            },
            children: [
                {
                    path: '/messengerAccount',
                    name: 'messengerAccount',
                    component: () => import('@/views/accountIntegration/messengerAccount/MessengerAccount.vue'),
                    meta: {
                        title: 'Facebook主页', // Facebook主页
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'messengerAccount', path: '/messengerAccount', title: 'Facebook主页'}
                        ]
                    }
                },
                {
                    path: '/instagramAccount',
                    name: 'instagramAccount',
                    component: () => import('@/views/accountIntegration/instagramAccount/InstagramAccount.vue'),
                    meta: {
                        title: 'Instagram', // Instagram
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'instagramAccount', path: '/instagramAccount', title: 'Instagram'}
                        ]
                    }
                }
            ]
        },
        {
            path: '/sessionManagement',
            name: 'sessionManagement',
            redirect: '/unassignedSession',
            meta: {
                title: '会话管理', // 会话管理
                icon: 'ChatDotRound',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2]
            },
            children: [
                {
                    path: '/unassignedSession',
                    name: 'unassignedSession',
                    component: () => import('@/views/sessionManagement/unassignedSession/UnassignedSession.vue'),
                    meta: {
                        title: '未分配会话', //未分配会话
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'unassignedSession', path: '/unassignedSession', title: '未分配会话'}
                        ]
                    }
                },
                {
                    path: '/assignedSession',
                    name: 'assignedSession',
                    component: () => import('@/views/sessionManagement/assignedSession/AssignedSession.vue'),
                    meta: {
                        title: '已分配会话', // 已分配会话
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'assignedSession', path: '/assignedSession', title: '已分配会话'}
                        ]
                    }
                }
            ],
        },
        {
            path: '/customerServiceManagement',
            name: 'customerServiceManagement',
            component: () => import('@/views/customerServiceManagement/CustomerServiceManagement.vue'),
            meta: {
                title: '客服管理', //客服管理
                icon: 'User',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2],
                breadcrumbs: [
                    {name: 'customerServiceManagement', path: '/customerServiceManagement', title: '客服管理'}
                ]
            }
        },
        {
            path: '/marketingInteraction',
            name: 'marketingInteraction',
            redirect: '/massSending',
            meta: {
                title: '营销互动', // 营销互动
                icon: 'DataLine',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2],
            },
            children: [
                {
                    path: '/massSending',
                    name: 'massSending',
                    component: () => import('@/views/marketingInteraction/massSendAndCircularPlan/CircularPlanAndMassSend.vue'),
                    meta: {
                        title: '群发管理', // 群发管理
                        icon: '',
                        showMenu: true,
                        keepAlive: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'massSending', path: '/massSending', title: '群发管理'}
                        ]
                    }
                },
                {
                    path: '/massSending/create',
                    name: 'massSendingCreate',
                    component: () => import('@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/components/MassSendCreateAndUpdate.vue'),
                    meta: {
                        title: '创建群发任务', // 创建群发任务
                        icon: '',
                        showMenu: false,
                        activeMenu: '/massSending',
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'massSending', path: '/massSending', title: '群发管理'},
                            {name: 'massSendingCreate', path: '/massSending/create', title: '创建群发任务'}
                        ]
                    }
                },
                {
                    path: '/massSending/edit',
                    name: 'massSendingEdit',
                    component: () => import('@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/components/MassSendCreateAndUpdate.vue'),
                    meta: {
                        title: '编辑群发任务', // 编辑群发任务
                        icon: '',
                        showMenu: false,
                        activeMenu: '/massSending',
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'massSending', path: '/massSending', title: '群发管理'},
                            {name: 'massSendingEdit', path: '/massSending/edit', title: '编辑群发任务'}
                        ]
                    }
                },
                {
                    path: '/massSending/detail',
                    name: 'massSendingDetail',
                    component: () => import('@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/components/MassSendDetail.vue'),
                    meta: {
                        title: '群发任务详情', // 群发任务详情
                        icon: '',
                        showMenu: false,
                        activeMenu: '/massSending',
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'massSending', path: '/massSending', title: '群发管理'},
                            {name: 'massSendingDetail', path: '/massSending/detail', title: '群发任务详情'}
                        ]
                    }
                },
                {
                    path: '/circularPlan/create',
                    name: 'circularPlanCreate',
                    component: () => import('@/views/marketingInteraction/massSendAndCircularPlan/circularPlan/components/AddCircularPlanTask.vue'),
                    meta: {
                        title: '创建循环计划任务', // 创建循环计划任务
                        icon: '',
                        showMenu: false,
                        activeMenu: '/massSending',
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'massSending', path: '/massSending', title: '群发管理'},
                            {name: 'circularPlanCreate', path: '/circularPlan/create', title: '创建循环计划任务'}
                        ]
                    }
                },
                {
                    path: '/massSendTemplate',
                    name: 'massSendTemplate',
                    component: () => import('@/views/marketingInteraction/massSendTemplate/MassSendTemplate.vue'),
                    meta: {
                        title: '群发模板管理', // 群发模板管理
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'massSendTemplate', path: '/massSendTemplate', title: '群发模板管理'}
                        ]
                    }
                },
            ]
        },
        {
            path: '/myClient',
            name: 'myClient',
            redirect: '/customerList',
            meta: {
                title: '我的客户', // 我的客户
                icon: 'Odometer',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2],
            },
            children: [
                {
                    path: '/customerList',
                    name: 'customerList',
                    component: () => import('@/views/myClient/customerList/CustomerList.vue'),
                    meta: {
                        title: '客户列表', // 客户列表
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'customerList', path: '/customerList', title: '客户列表'}
                        ]
                    }
                },
                {
                    path: '/labelSetting',
                    name: 'labelSetting',
                    component: () => import('@/views/myClient/labelSetting/LabelSetting.vue'),
                    meta: {
                        title: '标签设置', // 标签设置
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'labelSetting', path: '/labelSetting', title: '标签设置'}
                        ]
                    }
                },
            ]
        },
        {
            path: '/preventOffBookDeals',
            name: 'preventOffBookDeals',
            redirect: '/monitorWordSetting',
            meta: {
                title: '防飞单管理', // 防飞单管理
                icon: 'Compass',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2],
            },
            children: [
                {
                    path: '/monitorWordSetting',
                    name: 'monitorWordSetting',
                    component: () => import('@/views/PreventOffBookDeals/monitorWordSetting/MonitorWordSetting.vue'),
                    meta: {
                        title: '敏感词设置', // 敏感词设置
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'monitorWordSetting', path: '/monitorWordSetting', title: '敏感词设置'}
                        ]
                    }
                },
                {
                    path: '/monitorWordTriggerRecord',
                    name: 'monitorWordTriggerRecord',
                    component: () => import('@/views/PreventOffBookDeals/monitorWordTriggerRecord/MonitorWordTriggerRecord.vue'),
                    meta: {
                        title: '敏感词触发记录', // 敏感词触发记录
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'monitorWordTriggerRecord', path: '/monitorWordTriggerRecord', title: '敏感词触发记录'}
                        ]
                    }
                },
                {
                    path: '/paymentController',
                    name: 'paymentController',
                    component: () => import('@/views/PreventOffBookDeals/paymentController/PaymentController.vue'),
                    meta: {
                        title: '收款防控', // 收款防控
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'paymentController', path: '/paymentController', title: '收款防控'}
                        ]
                    }
                },
                {
                    path: '/violationRecord',
                    name: 'violationRecord',
                    component: () => import('@/views/PreventOffBookDeals/violationPayment/ViolationPayment.vue'),
                    meta: {
                        title: '违规收款记录', // 违规收款记录
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'violationRecord', path: '/violationRecord', title: '违规收款记录'}
                        ]
                    }
                },
                {
                    path: '/violationRecord/paymentWhitelist',
                    name: 'paymentWhitelist',
                    component: () => import('@/views/PreventOffBookDeals/paymentWhitelist/PaymentWhitelist.vue'),
                    meta: {
                        title: '收款白名单', // 收款白名单
                        icon: '',
                        showMenu: false,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'violationRecord', path: '/violationRecord', title: '违规收款记录'},
                            {name: 'paymentWhitelist', path: '/violationRecord/paymentWhitelist', title: '收款白名单'}
                        ]
                    }
                }
            ]
        },
        {
            path: '/statistics',
            name: 'statistics',
            redirect: '/workOrder',
            meta: {
                title: '统计分析', // 统计分析
                icon: 'DataBoard',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2]
            },
            children: [
                {
                    path: '/workOrder',
                    name: 'workOrder',
                    component: () => import('@/views/statistics/workOrder/WorkOrder.vue'),
                    meta: {
                        title: '渠道统计工单', // 渠道统计工单
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'statistics', path: '/statistics', title: '统计分析'},
                            {name: 'workOrder', path: '/workOrder', title: '渠道统计工单'}
                        ]
                    }
                }
            ]
        },
        {
            path: '/scriptAndMaterials',
            name: 'scriptAndMaterials',
            redirect: '/chatLibrary',
            meta: {
                title: '话术与素材', //话术与素材
                icon: 'Document',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2]
            },
            children: [
                {
                    path: '/chatLibrary',
                    name: 'chatLibrary',
                    component: () => import('@/views/scriptAndMaterials/chatLibrary/ChatLibrary.vue'),
                    meta: {
                        title: '话术库', //话术库
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'chatLibrary', path: '/chatLibrary', title: '话术库'}
                        ]
                    }
                },
                {
                    path: '/materialCentral',
                    name: 'materialCentral',
                    component: () => import('@/views/scriptAndMaterials/materialCentral/MaterialCentral.vue'),
                    meta: {
                        title: '素材中心', // 素材中心
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'materialCentral', path: '/materialCentral', title: '素材中心'}
                        ]
                    }
                }
            ]
        },
        {
            path: '/commonSettings',
            name: 'commonSettings',
            redirect: '/welcomeMessage',
            meta: {
                title: '常用设置', // 常用设置
                icon: 'Operation',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2]
            },
            children: [
                {
                    path: '/welcomeMessage',
                    name: 'welcomeMessage',
                    component: () => import('@/views/commonSettings/welcomeMessage/WelcomeMessage.vue'),
                    meta: {
                        title: '进粉欢迎语', // 进粉欢迎语
                        icon: '',
                        showMenu: true,
                        isAdmin: true,
                        roles: [1, 2],
                        breadcrumbs: [
                            {name: 'commonSettings', path: '/commonSettings', title: '常用设置'},
                            {name: 'welcomeMessage', path: '/welcomeMessage', title: '进粉欢迎语'}
                        ]
                    }
                }
            ]
        },
        {
            path: '/chatHistory',
            name: 'chatHistory',
            component: () => import('@/views/chatHistory/ChatRecord.vue'),
            meta: {
                title: '聊天记录', // 聊天记录
                icon: 'Message',
                showMenu: true,
                isAdmin: true,
                roles: [1, 2],
                breadcrumbs: [
                    {name: 'chatHistory', path: '/chatHistory', title: '聊天记录'}
                ]
            }
        }
    ]
}

export default adminRoute
