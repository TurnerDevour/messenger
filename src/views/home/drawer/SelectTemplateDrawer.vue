<script setup>
import MassSendTemplate from "@/views/marketing/massSendTemplate/MassSendTemplate.vue";

const props = defineProps({
  drawer: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['update:drawer', 'emitSelectTemplateRow'])

const receiveSelectTemplateRow = (row) => {
  emit('emitSelectTemplateRow', row);

  handleClose()
}

const handleClose = () => {
  emit('update:drawer', false);
}
</script>

<template>
  <CustomDrawer
      :model-value="drawer"
      :with-header="true"
      :show-footer="false"
      title="选择模板"
      size="70%"
      @close="handleClose"
  >
    <div class="h-full min-h-0 overflow-hidden">
      <MassSendTemplate
          action="select2"
          @selectTemplateRow="receiveSelectTemplateRow"
      />
    </div>
  </CustomDrawer>
</template>