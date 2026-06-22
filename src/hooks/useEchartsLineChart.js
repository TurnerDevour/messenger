let echartsModule = null
let echartsModulePromise = null
let isEchartsRegistered = false

const loadEcharts = async () => {
    if (echartsModule) return echartsModule
    if (echartsModulePromise) return echartsModulePromise

    echartsModulePromise = Promise.all([
        import('echarts/core'),
        import('echarts/charts'),
        import('echarts/components'),
        import('echarts/renderers')
    ]).then(([echarts, charts, components, renderers]) => {
        if (!isEchartsRegistered) {
            echarts.use([
                charts.LineChart,
                components.TitleComponent,
                components.TooltipComponent,
                components.LegendComponent,
                components.GridComponent,
                renderers.CanvasRenderer
            ])
            isEchartsRegistered = true
        }

        echartsModule = echarts
        return echartsModule
    }).catch((error) => {
        echartsModulePromise = null
        throw error
    })

    return echartsModulePromise
}

export default function useEchartsLineChart() {
    const chartDomRef = ref(null)
    let chartInstance = null
    let isUnmounted = false

    const handleResize = () => {
        chartInstance?.resize()
    }

    const ensureChartInstance = async () => {
        if (!chartDomRef.value || isUnmounted) return null

        const echarts = await loadEcharts()
        if (isUnmounted || !chartDomRef.value) return

        if (!chartInstance) {
            chartInstance = echarts.init(chartDomRef.value)
            window.addEventListener('resize', handleResize)
        } else {
            chartInstance.resize()
        }

        return chartInstance
    }

    const showLoading = async (loadingOption = {}) => {
        const instance = await ensureChartInstance()
        instance?.showLoading('default', loadingOption)
    }

    const hideLoading = () => {
        chartInstance?.hideLoading()
    }

    const renderLineChart = async (option) => {
        const instance = await ensureChartInstance()
        if (!instance) return

        instance.setOption(option)
    }

    const disposeChart = () => {
        window.removeEventListener('resize', handleResize)
        if (chartInstance) {
            chartInstance.dispose()
            chartInstance = null
        }
    }

    onUnmounted(() => {
        isUnmounted = true
        disposeChart()
    })

    return {
        chartDomRef,
        renderLineChart,
        showLoading,
        hideLoading,
        disposeChart,
        loadEcharts
    }
}


