<script setup>
import Contact from "./components/Contact.vue";
import Session from "./components/Session.vue";
import Record from "./components/Record.vue";
</script>

<template>
  <div class="flex p-2.5 h-full">
    <!--联系人列表-->
    <Contact/>
    <!--会话列表-->
    <Session/>
    <!--历史记录-->
    <Record/>
  </div>
</template>
