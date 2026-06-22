<script setup>
const props = defineProps({
  prefix: {
    type: String,
    default: "icon",
  },
  iconClass: {
    type: String,
    required: false,
    default: "",
  },
  color: {
    type: String,
    default: "#fff",
  },
  size: {
    type: String,
    default: "14px",
  },
});

const symbolId = computed(() => `#${props.prefix}-${props.iconClass}`);
</script>

<template>
  <svg
      :style="'width:' + size + ';height:' + size"
      class="svg-icon"
  >
    <use :fill="color" :xlink:href="symbolId"/>
  </svg>
</template>

<style scoped>
.svg-icon {
  display: inline-block;
  width: 14px;
  height: 14px;
  overflow: hidden;
  vertical-align: -0.15em;
  outline: none;
  fill: currentcolor;
}
</style>
