<script setup>
import EmojiPicker from 'vue3-emoji-picker'
import 'vue3-emoji-picker/css'

const emit = defineEmits(['selectEmoji'])

// 选择表情
const onSelectEmoji = (emoji) => {
  emit('selectEmoji', emoji)
}
</script>

<template>
  <EmojiPicker
      :native="true"
      disable-skin-tones
      disable-sticky-group-names
      hide-group-icons
      hide-group-names
      hide-search
      mode="append"
      @select="onSelectEmoji"
  />
</template>

<style lang="scss">
.v3-footer {
  display: none !important;
}

.v3-emoji-picker .v3-body {
  padding: initial;
}

.v3-emoji-picker .v3-body .v3-body-inner {
  padding: initial;
}

.v3-emoji-picker {
  height: 160px;
  border-radius: initial;
}
</style>
