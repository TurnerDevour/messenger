import {websocketHost} from "@/utils/config.js";


export default function useWebsocket(token, onMessage, heartbeatInterval = 30000) {
    const socketTask = ref(null);
    const manualDisconnect = ref(false);
    const url = `${websocketHost}?ID=${token}`;
    let heartbeatTimer = null;

    const connect = () => {
        if (socketTask.value || manualDisconnect.value) return;
        console.log('WebSocket 连接中...', url);
        socketTask.value = new WebSocket(url);

        socketTask.value.onopen = () => {
            console.log('WebSocket 已打开');
            startHeartbeat();
        };

        socketTask.value.onmessage = (e) => {
            onMessage && onMessage(JSON.parse(e.data));
        };

        socketTask.value.onclose = () => {
            console.log('WebSocket 关闭');
            stopHeartbeat();
            socketTask.value = null;
            if (!manualDisconnect.value) {
                setTimeout(connect, 5000);
            }
        };

        socketTask.value.onerror = (err) => {
            console.error('WebSocket 错误', err);
            stopHeartbeat();
            socketTask.value?.close();
            socketTask.value = null;
            if (!manualDisconnect.value) {
                setTimeout(connect, 5000);
            }
        };
    };

    const disconnect = () => {
        console.log('主动断开 WebSocket');
        manualDisconnect.value = true;
        if (socketTask.value) {
            socketTask.value.close();
            stopHeartbeat();
            socketTask.value = null;
        }
    };

    const startHeartbeat = () => {
        heartbeatTimer = setInterval(() => {
            if (socketTask.value?.readyState === WebSocket.OPEN) {
                socketTask.value.send(JSON.stringify({cmd: 'ping'}));
            } else {
                stopHeartbeat();
                socketTask.value = null;
                if (!manualDisconnect.value) {
                    connect();
                }
            }
        }, heartbeatInterval);
    };

    const stopHeartbeat = () => {
        clearInterval(heartbeatTimer);
    };

    const sendMessage = (msg) => {
        if (socketTask.value?.readyState === WebSocket.OPEN) {
            socketTask.value.send(JSON.stringify(msg));
        } else {
            console.log('WebSocket 未打开，尝试重连');
            socketTask.value = null;
            if (!manualDisconnect.value) {
                connect();
            }
        }
    };

    return {socketTask, connect, disconnect, sendMessage};
}
