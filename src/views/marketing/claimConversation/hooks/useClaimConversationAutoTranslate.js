import useSessionAutoTranslate from "@/hooks/useSessionAutoTranslate.js";
import {useClaimConversationStore} from "@/store/modules/useClaimConversationStore.js";

export default function useClaimConversationAutoTranslate({chatContainer, msgList, isAutoTranslatableMessage}) {
    const claimConversationStore = useClaimConversationStore()
    return useSessionAutoTranslate({
        chatContainer,
        msgList,
        isAutoTranslatableMessage,
        createSessionSnapshot: () => claimConversationStore.createSessionSnapshot(),
        isSessionSnapshotCurrent: (snapshot) => claimConversationStore.isSessionSnapshotCurrent(snapshot),
        isAutoTranslateEnabled: () => claimConversationStore.autoTranslateEnabled,
    })
}