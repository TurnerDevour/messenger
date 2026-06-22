import dayjs from 'dayjs'
import {computed, nextTick, ref, watch} from 'vue'
import {countChannelType, getChannelPage} from '@/api/tenantInfo.js'

/**
 * @description 首页会话列表的筛选逻辑
 * @param sessionStore
 * @param getCronyList
 * @param tagIds
 * @param createTime
 * @param createTimeEnd
 * @param lastChatTime
 * @param lastChatTimeEnd
 * @param _selectedChannelTypeFansList
 * @param _selectedChannelIds
 * @param _selectedAccountIds
 */
export function useHomeContactSessionFilter({
                                                sessionStore,
                                                getCronyList,
                                                tagIds,
                                                createTime,
                                                createTimeEnd,
                                                lastChatTime,
                                                lastChatTimeEnd,
                                                _selectedChannelTypeFansList,
                                                _selectedChannelIds,
                                                _selectedAccountIds,
                                            }) {
    const dateCreateTimeRange = ref(null)
    const dateLastChatTimeRange = ref(null)
    const filterTabActive = ref('channelAccount')
    const popoverVisible = ref(false)
    const setTagVisible = ref(false)
    const labelList = ref([])
    const appliedDateCreateTimeRange = ref(null)
    const appliedDateLastChatTimeRange = ref(null)
    const appliedLabelList = ref([])
    const appliedTagIds = ref([])

    const fbAndInsAccountList = ref([])
    const totalAccountCount = ref(0)
    const selectedAccountIds = ref([0])
    const channelName = ref(null)
    const channelList = ref([])
    const selectedChannelIds = ref([])
    const checkAllChannels = ref(false)
    const isIndeterminateChannels = ref(false)
    const channelLoading = ref(false)

    const filterIconColor = computed(() => {
        return (
            dateCreateTimeRange.value !== null ||
            dateLastChatTimeRange.value !== null ||
            labelList.value.length > 0 ||
            _selectedChannelIds.value.length > 0 ||
            _selectedAccountIds.value.some(id => id !== 0)
        )
            ? '#5861FE'
            : '#999999'
    })

    const channelTypes = computed(() => {
        if (selectedAccountIds.value.includes(0)) return []
        const idToType = new Map(fbAndInsAccountList.value.map(item => [item.id, item.channelType]))
        const types = selectedAccountIds.value.map(id => idToType.get(id)).filter(t => t && t !== 'all')
        return Array.from(new Set(types))
    })

    const allFansTypesByChannel = computed(() => {
        const map = new Map()
        for (const item of fbAndInsAccountList.value) {
            if (item.fansType == null) continue
            const arr = map.get(item.channelType) || []
            if (!arr.includes(item.fansType)) arr.push(item.fansType)
            map.set(item.channelType, arr)
        }
        return map
    })

    const selectedChannelTypeFansList = computed(() => {
        const result = []

        const idToChannelType = new Map(channelList.value.map(item => [item.channelId, item.channelType]))
        const rightChannelTypes = [...new Set(
            selectedChannelIds.value
                .map(id => idToChannelType.get(id))
                .filter(type => type != null)
        )]

        const leftFansTypeMap = fbAndInsAccountList.value
            .filter(item => selectedAccountIds.value.includes(item.id) && item.fansType != null)
            .reduce((map, item) => {
                const arr = map.get(item.channelType) || []
                if (!arr.includes(item.fansType)) arr.push(item.fansType)
                map.set(item.channelType, arr)
                return map
            }, new Map())

        if (
            selectedAccountIds.value.includes(0) &&
            channelName.value == null &&
            channelList.value.length > 0 &&
            selectedChannelIds.value.length === channelList.value.length
        ) {
            return []
        }

        if (!selectedAccountIds.value.includes(0)) {
            for (const [type, fansArr] of leftFansTypeMap.entries()) {
                for (const fansType of fansArr) {
                    result.push({channelType: type, fansType})
                }
            }
            return result
        }

        if (rightChannelTypes.length > 0) {
            for (const type of rightChannelTypes) {
                const fansArr =
                    leftFansTypeMap.get(type) ||
                    (selectedAccountIds.value.includes(0)
                        ? allFansTypesByChannel.value.get(type) || []
                        : [])
                for (const fansType of fansArr) {
                    result.push({channelType: type, fansType})
                }
            }
            return result
        }

        return []
    })

    const cloneDateRange = (value) => (Array.isArray(value) ? [...value] : null)
    const cloneLabelList = (value) => Array.isArray(value) ? value.map(item => ({...item})) : []

    const syncAppliedFilterSnapshot = () => {
        appliedDateCreateTimeRange.value = cloneDateRange(dateCreateTimeRange.value)
        appliedDateLastChatTimeRange.value = cloneDateRange(dateLastChatTimeRange.value)
        appliedLabelList.value = cloneLabelList(labelList.value)
        appliedTagIds.value = [...tagIds.value]
    }

    const restoreDraftFilterSnapshot = () => {
        dateCreateTimeRange.value = cloneDateRange(appliedDateCreateTimeRange.value)
        dateLastChatTimeRange.value = cloneDateRange(appliedDateLastChatTimeRange.value)
        labelList.value = cloneLabelList(appliedLabelList.value)
        tagIds.value = [...appliedTagIds.value]

        if (dateCreateTimeRange.value) {
            createTime.value = dayjs(dateCreateTimeRange.value[0]).format('YYYY-MM-DD 00:00:00')
            createTimeEnd.value = dayjs(dateCreateTimeRange.value[1]).format('YYYY-MM-DD 23:59:59')
        } else {
            createTime.value = null
            createTimeEnd.value = null
        }

        if (dateLastChatTimeRange.value) {
            lastChatTime.value = dayjs(dateLastChatTimeRange.value[0]).format('YYYY-MM-DD 00:00:00')
            lastChatTimeEnd.value = dayjs(dateLastChatTimeRange.value[1]).format('YYYY-MM-DD 23:59:59')
        } else {
            lastChatTime.value = null
            lastChatTimeEnd.value = null
        }
    }

    const getAllChannelAccountCount = async () => {
        try {
            const res = await countChannelType()
            if (res.status === 0) {
                const data = Array.isArray(res.data) ? res.data : []
                const getQty = (type) => data.find(item => item.channelType === type)?.qty || 0
                totalAccountCount.value = data.reduce((sum, curr) => sum + (curr.qty || 0), 0)
                fbAndInsAccountList.value = [
                    {
                        id: 0,
                        channelType: 'all',
                        channelTypeName: '所有社媒账号',
                        fansType: null,
                        qty: totalAccountCount.value,
                        border: true,
                    },
                    {
                        id: 1,
                        channelType: 'title',
                        title: 'Facebook',
                        fansType: null,
                        qty: getQty('messenger'),
                    },
                    {
                        id: 2,
                        channelType: 'messenger',
                        channelTypeName: 'FB私信',
                        fansType: 1,
                        qty: 0,
                    },
                    {
                        id: 3,
                        channelType: 'messenger',
                        channelTypeName: 'FB帖子评论',
                        fansType: 3,
                        qty: 0,
                        border: true,
                    },
                    {
                        id: 4,
                        channelType: 'title',
                        title: 'Instagram',
                        fansType: null,
                        qty: getQty('instagram'),
                    },
                    {
                        id: 5,
                        channelType: 'instagram',
                        channelTypeName: 'ins私信',
                        fansType: 1,
                        qty: 0,
                    },
                    {
                        id: 6,
                        channelType: 'instagram',
                        channelTypeName: 'ins帖子评论',
                        fansType: 3,
                        qty: 0,
                    },
                ]
                selectedAccountIds.value = [0]
            }
        } catch (e) {
            console.log(e)
        }
    }

    const getChannelList = async () => {
        channelLoading.value = true
        try {
            const res = await getChannelPage({
                current: 1,
                size: 9999,
                channelName: channelName.value,
                channelTypes: channelTypes.value,
            })
            if (res.status === 0) {
                channelList.value = res.data.records
            }
        } catch (e) {
            console.log(e)
        } finally {
            channelLoading.value = false
        }
    }

    const toggleAccount = (item) => {
        if (item.id === 0) {
            selectedAccountIds.value = [0]
            getChannelList()
            return
        }
        if (selectedAccountIds.value.includes(0)) {
            selectedAccountIds.value = []
        }
        const idx = selectedAccountIds.value.indexOf(item.id)
        if (idx === -1) {
            selectedAccountIds.value.push(item.id)
        } else {
            selectedAccountIds.value.splice(idx, 1)
        }
        if (selectedAccountIds.value.length === 0) {
            selectedAccountIds.value = [0]
        }
        getChannelList()
    }

    const showChannelAccountPopover = async () => {
        await getAllChannelAccountCount()

        if (_selectedAccountIds.value.length > 0 && _selectedAccountIds.value[0] !== 0) {
            selectedAccountIds.value = [..._selectedAccountIds.value]
        } else {
            selectedAccountIds.value = [0]
        }

        await getChannelList()
        const list = channelList.value.map(item => item.channelId)

        if (_selectedChannelIds.value.length > 0) {
            const ids = _selectedChannelIds.value.filter(id => list.includes(id))
            selectedChannelIds.value = ids.length > 0 ? ids : []
        } else {
            selectedChannelIds.value = list
        }

        const len = selectedChannelIds.value.length
        checkAllChannels.value = list.length > 0 && len === list.length
        isIndeterminateChannels.value = len > 0 && len < list.length
    }

    const hideChannelAccountPopover = () => {
        selectedAccountIds.value = [0]
        channelName.value = null
        selectedChannelIds.value = []
        checkAllChannels.value = false
        isIndeterminateChannels.value = false
        filterTabActive.value = 'channelAccount'
    }

    const handleRestFilter = () => {
        dateCreateTimeRange.value = null
        dateLastChatTimeRange.value = null
        createTime.value = null
        createTimeEnd.value = null
        lastChatTime.value = null
        lastChatTimeEnd.value = null
        labelList.value = []
        tagIds.value = []

        selectedAccountIds.value = [0]
        channelName.value = null
        _selectedChannelTypeFansList.value = []
        _selectedChannelIds.value = []
        _selectedAccountIds.value = [0]
        appliedDateCreateTimeRange.value = null
        appliedDateLastChatTimeRange.value = null
        appliedLabelList.value = []
        appliedTagIds.value = []
        selectedChannelIds.value = []
        checkAllChannels.value = false
        isIndeterminateChannels.value = false

        getCronyList()
        popoverVisible.value = false
        filterTabActive.value = 'channelAccount'
    }

    const handleCreateTimeDateChange = (val) => {
        if (val) {
            createTime.value = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
            createTimeEnd.value = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
        } else {
            createTime.value = null
            createTimeEnd.value = null
        }
        sessionStore.setDetailInfo(null)
    }

    const handleLastChatTimeDateChange = (val) => {
        if (val) {
            lastChatTime.value = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
            lastChatTimeEnd.value = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
        } else {
            lastChatTime.value = null
            lastChatTimeEnd.value = null
        }
        sessionStore.setDetailInfo(null)
    }

    const handleTagClose = (item) => {
        labelList.value = labelList.value.filter(tag => tag.id !== item.id)
        tagIds.value = tagIds.value.filter(id => id !== item.id)
    }

    const setTag = () => {
        setTagVisible.value = true
    }

    const reopenCustomerTagsPopover = () => {
        filterTabActive.value = 'customerTags'
        nextTick(() => {
            popoverVisible.value = true
        })
    }

    const handleSetTagVisibleChange = (visible) => {
        setTagVisible.value = visible

        if (!visible) {
            reopenCustomerTagsPopover()
        }
    }

    const emitSetTagData = (data) => {
        labelList.value = data.tagList
        tagIds.value = data.tagIds
        sessionStore.setDetailInfo(null)
        reopenCustomerTagsPopover()
    }

    const handleCheckAllChannelsChange = (val) => {
        selectedChannelIds.value = val ? channelList.value.map(item => item.channelId) : []
        isIndeterminateChannels.value = false
    }

    const handleChannelGroupChange = (val) => {
        const total = channelList.value.length
        checkAllChannels.value = total > 0 && val.length === total
        isIndeterminateChannels.value = val.length > 0 && val.length < total
    }

    const handleFilter = () => {
        syncAppliedFilterSnapshot()
        _selectedChannelTypeFansList.value = [...selectedChannelTypeFansList.value]
        _selectedChannelIds.value = [...selectedChannelIds.value]
        _selectedAccountIds.value = [...selectedAccountIds.value]
        popoverVisible.value = false
        getCronyList()
        filterTabActive.value = 'channelAccount'
    }

    watch(popoverVisible, async (val) => {
        if (val) {
            await showChannelAccountPopover()
        } else {
            restoreDraftFilterSnapshot()
            hideChannelAccountPopover()
        }
    })

    watch(channelList, (list, oldList) => {
        const ids = list.map(item => item.channelId)
        let newSelected = selectedChannelIds.value.filter(channelId => ids.includes(channelId))

        const oldIds = oldList ? oldList.map(item => item.channelId) : []
        const introducedIds = ids.filter(id => !oldIds.includes(id))
        newSelected = [...new Set([...newSelected, ...introducedIds])]

        selectedChannelIds.value = newSelected

        const len = selectedChannelIds.value.length
        checkAllChannels.value = ids.length > 0 && len === ids.length
        isIndeterminateChannels.value = len > 0 && len < ids.length
    })

    return {
        channelLoading,
        dateCreateTimeRange,
        dateLastChatTimeRange,
        filterTabActive,
        popoverVisible,
        setTagVisible,
        labelList,
        filterIconColor,
        fbAndInsAccountList,
        selectedAccountIds,
        channelName,
        channelList,
        selectedChannelIds,
        checkAllChannels,
        isIndeterminateChannels,
        getAllChannelAccountCount,
        getChannelList,
        toggleAccount,
        handleRestFilter,
        handleCreateTimeDateChange,
        handleLastChatTimeDateChange,
        handleTagClose,
        setTag,
        handleSetTagVisibleChange,
        emitSetTagData,
        handleCheckAllChannelsChange,
        handleChannelGroupChange,
        handleFilter,
    }
}

