import {createRouter, createWebHistory} from "vue-router";
import publicRoutes from "@/router/routes/public.js";
import customerServiceRoute from "@/router/routes/customer-service.js";
import adminRoute from "@/router/routes/admin.js";

const routes = [
    ...publicRoutes,
    customerServiceRoute,
    adminRoute
]

const router = createRouter({
    history: createWebHistory('/ms/'),
    routes
})

export default router
