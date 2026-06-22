import {ref, reactive} from 'vue';
import {staticFileUrl} from "@/utils/config.js";
import {formatTime} from "./useMessageUtils.js";

export function useAudioPlayer() {
    const playingId = ref(null);
    const audioInstanceMap = reactive({});
    const progressMap = reactive({});
    const remainingMap = reactive({});
    const positionMap = reactive({});
    let currentAudio = null;

    const getBars = (duration, id) => {
        const MAX_BARS = 30
        const ms = duration ?? remainingMap[id] ?? 0
        const sec = Math.max(Math.ceil(ms / 1000), 1)
        const count = Math.min(sec, MAX_BARS)
        return Array.from({length: count}, () => Math.floor(Math.random() * 8) + 4)
    }

    const createOrGetAudio = (item) => {
        const audioData = item.msgType === 'refermsg'
            ? item.otherContent?.otherContent[0]
            : item.otherContent[0];
        const src = staticFileUrl + audioData.path;

        let audio = audioInstanceMap[item.id];
        if (audio) {
            if (!audioData.bars) {
                if (audio.readyState >= 1) {
                    const durationMs = Math.ceil(audio.duration * 1000);
                    audioData.duration = durationMs;
                    audioData.durationFormatted = formatTime(durationMs);
                    audioData.bars = getBars(durationMs, item.id);
                    remainingMap[item.id] = durationMs;
                } else {
                    audio.addEventListener('loadedmetadata', () => {
                        const durationMs = Math.ceil(audio.duration * 1000);
                        audioData.duration = durationMs;
                        audioData.durationFormatted = formatTime(durationMs);
                        audioData.bars = getBars(durationMs, item.id);
                        remainingMap[item.id] = durationMs;
                    }, {once: true});
                }
            }
            return audio;
        }

        audio = new Audio(src);
        audio.preload = 'auto';
        audioInstanceMap[item.id] = audio;

        audio.addEventListener('loadedmetadata', () => {
            const durationMs = Math.ceil(audio.duration * 1000);
            audioData.duration = durationMs;
            audioData.durationFormatted = formatTime(durationMs);
            audioData.bars = getBars(durationMs, item.id);
            remainingMap[item.id] = durationMs;
        });

        audio.addEventListener('timeupdate', () => {
            if (!audio.duration) return;
            const remainMs = Math.ceil((audio.duration - audio.currentTime) * 1000);
            progressMap[item.id] = audio.currentTime / audio.duration;
            remainingMap[item.id] = remainMs;
            audioData.durationFormatted = formatTime(remainMs);
        });

        audio.addEventListener('play', () => {
            playingId.value = item.id;
            currentAudio = audio;
        });

        audio.addEventListener('pause', () => {
            if (audio.currentTime < audio.duration) {
                positionMap[item.id] = audio.currentTime;
                if (playingId.value === item.id) playingId.value = null;
            }
        });

        audio.addEventListener('ended', () => {
            playingId.value = null;
            progressMap[item.id] = 0;
            remainingMap[item.id] = audioData.duration;
            audio.currentTime = 0;
            positionMap[item.id] = 0;
        });

        return audio;
    };

    const resetOthers = (keepId) => {
        Object.entries(audioInstanceMap).forEach(([id, a]) => {
            if (id !== keepId) {
                a.pause();
                a.currentTime = 0;
                progressMap[id] = 0;
                positionMap[id] = 0;
                if (a.duration) {
                    remainingMap[id] = Math.ceil(a.duration * 1000);
                }
            }
        });
    };

    const toggleAudio = (item) => {
        const audio = createOrGetAudio(item);

        if (!audio.paused && playingId.value === item.id) {
            positionMap[item.id] = audio.currentTime;
            audio.pause();
            return;
        }

        if (audio.paused && playingId.value === null && positionMap[item.id] != null && playingId.value !== item.id) {

        } else if (playingId.value !== item.id) {
            resetOthers(item.id);
        }

        if (positionMap[item.id] != null && positionMap[item.id] > 0 && Math.abs(audio.currentTime - positionMap[item.id]) > 0.05) {
            audio.currentTime = positionMap[item.id];
        }

        audio.play().catch(() => {
        });
    };

    const resetAudio = () => {
        if (currentAudio) {
            currentAudio.pause()
            currentAudio = null
        }
        playingId.value = null
        Object.keys(progressMap).forEach(key => delete progressMap[key])
        Object.keys(remainingMap).forEach(key => delete remainingMap[key])
        Object.keys(audioInstanceMap).forEach(key => delete audioInstanceMap[key])
        Object.keys(positionMap).forEach(key => delete positionMap[key])
    }

    return {
        playingId,
        remainingMap,
        toggleAudio,
        getBars,
        resetAudio,
        createOrGetAudio
    };
}
