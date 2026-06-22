<script setup>
import MassSendTemplate from "@/views/marketingInteraction/massSendTemplate/MassSendTemplate.vue";

const props = defineProps({
  selectTemplateVisible: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['update:selectTemplateVisible', 'emitMassSendTemplateData'])

watch(() => props.selectTemplateVisible, (newValue) => {
  if (newValue) {

  }
})

const receiveSelectTemplateRow = (row) => {
  emit('emitMassSendTemplateData', row)
  handleClose()
}

const handleClose = () => {
  emit('update:selectTemplateVisible', false)
}

</script>

<template>
  <CustomDrawer
      :model-value="selectTemplateVisible"
      :with-header="true"
      :show-close-icon="false"
      :show-footer="false"
      title="选择模板"
      size="70%"
      @close="handleClose"
      :destroy-on-close="true"
  >
    <div class="h-full min-h-0 overflow-hidden">
      <MassSendTemplate
          action="select"
          @selectTemplateRow="receiveSelectTemplateRow"
      />
    </div>
  </CustomDrawer>
</template>