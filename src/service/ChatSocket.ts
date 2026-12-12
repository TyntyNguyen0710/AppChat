const URL = "wss://chat.longapp.io.vn/chat/chat";
const DEBUG = false;
const RECONNECT_DELAY_MS = 3000;

let socket: WebSocket | null = null;
let connecting: Promise<void> | null = null;
let connectingSocket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectEnabled = true;
let connectionGeneration = 0;

type SocketResponse = {
    event?: string;
    status?: string;
    mes?: string;
    data?: any;
};
type EventHandler = (res: SocketResponse) => void;

const handlers: Record<string, EventHandler[]> = {};
const openHandlers: Array<() => void> = [];
const closeHandlers: Array<() => void> = [];

export function onEvent(event: string, handler: EventHandler){
    if(!handlers[event]){
        handlers[event] = [];
    }
    handlers[event].push(handler);
    return ()=>{
        handlers[event] = handlers[event].filter((fn)=>fn !== handler);
    };
}

export function onOpen(handler: () => void){
    openHandlers.push(handler);
    return ()=>{
        const index = openHandlers.indexOf(handler);
        if(index >= 0){
            openHandlers.splice(index, 1);
        }
    };
}

export function onClose(handler: () => void){
    closeHandlers.push(handler);
    return ()=>{
        const index = closeHandlers.indexOf(handler);
        if(index >= 0){
            closeHandlers.splice(index, 1);
        }
    };
}

export function isConnected(){
    return socket !== null && socket.readyState === WebSocket.OPEN;
}

function notifyClose(){
    [...closeHandlers].forEach((fn)=>fn());
}

function scheduleReconnect(generation: number){
    if(!reconnectEnabled || reconnectTimer || generation !== connectionGeneration){
        return;
    }
    reconnectTimer = setTimeout(()=>{
        reconnectTimer = null;
        connect().catch(()=>{});
    }, RECONNECT_DELAY_MS);
}

export function connect(){
    reconnectEnabled = true;
    if(isConnected()){
        return Promise.resolve();
    }
    if(connecting){
        return connecting;
    }
    const generation = connectionGeneration;
    connecting = new Promise<void>((resolve, reject)=>{
        let settled = false;
        const rejectConnection = (error: Error)=>{
            if(settled){
                return;
            }
            settled = true;
            connecting = null;
            reject(error);
        };
        const ws = new WebSocket(URL);
        connectingSocket = ws;
        ws.onopen = ()=>{
            if(!reconnectEnabled || generation !== connectionGeneration){
                ws.close();
                rejectConnection(new Error("WebSocket connection was cancelled"));
                return;
            }
            socket = ws;
            connectingSocket = null;
            settled = true;
            connecting = null;
            [...openHandlers].forEach((fn)=>fn());
            resolve();
        };
        ws.onerror = ()=>{
            rejectConnection(new Error("Unable to connect to chat server"));
        };
        ws.onmessage = (e)=>{
            handleMessage(e.data);
        };
        ws.onclose = ()=>{
            if(socket === ws){
                socket = null;
            }
            if(connectingSocket === ws){
                connectingSocket = null;
            }
            rejectConnection(new Error("Chat connection closed"));
            if(generation === connectionGeneration){
                notifyClose();
                scheduleReconnect(generation);
            }
        };
    });
    return connecting;
}

// dung ket noi lai va dong ca socket dang mo hoac dang ket noi
export function disconnect(){
    reconnectEnabled = false;
    connectionGeneration += 1;
    if(reconnectTimer){
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }

    const openSocket = socket;
    const pendingSocket = connectingSocket;
    socket = null;
    connectingSocket = null;
    connecting = null;

    if(openSocket || pendingSocket){
        notifyClose();
    }
    [openSocket, pendingSocket].forEach((ws)=>{
        if(ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)){
            ws.close();
        }
    });
}

export function send(event: string, data?: any){
    if(!socket || socket.readyState !== WebSocket.OPEN){
        return false;
    }
    const payload: any = {event: event};
    if(data){
        payload.data = data;
    }
    if(DEBUG){
        console.log("->", payload);
    }
    socket.send(JSON.stringify({action: "onchat", data: payload}));
    return true;
}

function handleMessage(raw: string){
    let res: SocketResponse;
    try{
        res = JSON.parse(raw);
    }catch(e){
        if(DEBUG){
            console.log("Dữ liệu không phải JSON:", raw);
        }return;
    }
    if(DEBUG){
        console.log("<-", res);
    }
    const list = res.event ? handlers[res.event] : undefined;
    if(list){
        [...list].forEach((fn)=>fn(res));
    }
}
