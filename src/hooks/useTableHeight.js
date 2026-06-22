import {onMounted, onUnmounted, ref} from 'vue'

export default function useTableHeight() {
    const tableHeight = ref(0);

    const getViewportHeight = () => {
        return Math.floor(
            window.visualViewport?.height
            || window.innerHeight
            || document.documentElement?.clientHeight
            || 0
        )
    }

    const updateTableHeight = () => {
        tableHeight.value = getViewportHeight();
    };

    onMounted(() => {
        updateTableHeight();
        window.addEventListener('resize', updateTableHeight);
        window.visualViewport?.addEventListener('resize', updateTableHeight)
    });

    onUnmounted(() => {
        window.removeEventListener('resize', updateTableHeight);
        window.visualViewport?.removeEventListener('resize', updateTableHeight)
    });

    return {
        tableHeight
    };
}
