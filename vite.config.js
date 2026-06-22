import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import {resolve} from "path";
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import {ElementPlusResolver} from 'unplugin-vue-components/resolvers'
import {lazyImport, VxeResolver} from 'vite-plugin-lazy-import'

import {createSvgIconsPlugin} from "vite-plugin-svg-icons";
import viteCompression from 'vite-plugin-compression'


const pathSrc = resolve(__dirname, 'src')
const elementPlusIconNames = new Set(Object.keys(ElementPlusIconsVue))

const elementPlusIconsResolver = (name) => {
    if (elementPlusIconNames.has(name)) {
        return {
            name,
            from: '@element-plus/icons-vue',
        }
    }
}

const normalizePath = (id) => id.split('\\').join('/')

const buildManualChunks = (id) => {
    const normalizedId = normalizePath(id)

    if (normalizedId.includes('/node_modules/')) {
        if (/\/node_modules\/echarts\//.test(normalizedId)) {
            return 'echarts'
        }

        if (/\/node_modules\/(element-plus|@element-plus)\//.test(normalizedId)) {
            return 'element-plus'
        }

        if (/\/node_modules\/@vueuse\//.test(normalizedId)) {
            return 'vueuse'
        }

        if (/\/node_modules\/(vxe-table|vxe-pc-ui)\//.test(normalizedId)) {
            return 'vxe'
        }

        if (/\/node_modules\/(vue|vue-router|pinia|@vue)\//.test(normalizedId)) {
            return 'vue-core'
        }

        if (/\/node_modules\/(axios|qs|dayjs|qrcode)\//.test(normalizedId)) {
            return 'vendor-utils'
        }

        return 'vendor'
    }
}

export default defineConfig(({mode}) => {
    return {
        base: '/ms/',
        plugins: [
            vue(),
            AutoImport({
                imports: ['vue', '@vueuse/core', 'vue-router', 'pinia'],
                resolvers: [
                    ElementPlusResolver({importStyle: 'sass'})
                ],
            }),
            Components({
                resolvers: [
                    ElementPlusResolver({importStyle: 'sass'}),
                    elementPlusIconsResolver,
                ],
            }),
            createSvgIconsPlugin({
                iconDirs: [resolve(pathSrc, "assets/icons")],
                symbolId: "icon-[dir]-[name]",
            }),
            lazyImport({
                resolvers: [
                    VxeResolver({
                        libraryName: 'vxe-pc-ui'
                    }),
                    VxeResolver({
                        libraryName: 'vxe-table'
                    })
                ]
            }),
            ...(mode === 'production'
                ? [
                    viteCompression({
                        algorithm: 'gzip',
                        ext: '.gz',
                        deleteOriginFile: false,
                        threshold: 10240,
                    }),
                    viteCompression({
                        algorithm: 'brotliCompress',
                        ext: '.br',
                        deleteOriginFile: false,
                        threshold: 10240,
                    }),
                ]
                : []),
        ],
        resolve: {
            alias: {
                '@': resolve(__dirname, './src'),
            },
        },
        css: {
            preprocessorOptions: {
                scss: {
                    additionalData: `@use "@/assets/scss/element/variables.scss" as *;`,
                },
            },
        },
        esbuild: mode === 'production' ? {
            drop: ['console', 'debugger'],
        } : undefined,
        build: {
            chunkSizeWarningLimit: 1024,
            minify: mode === 'production' ? 'terser' : 'esbuild',
            cssMinify: true,
            reportCompressedSize: true,
            terserOptions: {
                compress: {
                    drop_console: true,
                    drop_debugger: true,
                    pure_funcs: ['console.log'],
                    passes: 2,
                },
                format: {
                    comments: false,
                },
            },
            rollupOptions: {
                output: {
                    manualChunks: buildManualChunks,
                },
            },
        },
        server: {
            host: '0.0.0.0',
            port: 5173,
            proxy: {
                '/fbmsapi': {
                    target: 'https://ms-test.damaigo.vip/',
                    changeOrigin: true,
                },
            },
        },
    }
})
