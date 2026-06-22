import useSessionAutoTranslate from "@/hooks/useSessionAutoTranslate.js";
import {useCustomerStore} from "@/store/modules/useCustomerStore.js";

export default function useCustomerDrawerAutoTranslate({chatContainer, msgList, isAutoTranslatableMessage}) {
    const customerStore = useCustomerStore()
    return useSessionAutoTranslate({
        chatContainer,
        msgList,
        isAutoTranslatableMessage,
        createSessionSnapshot: () => customerStore.createSessionSnapshot(),
        isSessionSnapshotCurrent: (snapshot) => customerStore.isSessionSnapshotCurrent(snapshot),
        isAutoTranslateEnabled: () => customerStore.autoTranslateEnabled,
    })
}