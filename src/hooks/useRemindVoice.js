import { useUserConfigStore } from "@/store/modules/useUserConfigStore.js";
import remindAudio from "@/assets/audio/remind.mp3";

export function useRemindVoice() {
  const userConfigStore = useUserConfigStore();

  const playRemindVoice = () => {
    if (userConfigStore.isRemindVoiceOpen) {
      const audio = new Audio(remindAudio);
      audio.play().catch(e => {
        console.warn('播放提示音失败:', e);
      });
    }
  };

  return {
    playRemindVoice
  };
}

