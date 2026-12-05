import {Sidebar} from "../components/Sidebar";
import {ChatWindow} from "../components/ChatWindow";
import { useChat } from "../context/ChatContext";

export function Chat(){
    const chat = useChat();
    return(
        <div className='container-fluid'>
            <div className='row vh-100'>
                <div className={'col-md-4 col-lg-3 border-end p-0 ' + (chat.showChat ? 'd-none d-md-block' : '')}>
                    <Sidebar/>
                </div>
                <div className={'col-md-8 col-lg-9 p-0 ' + (chat.showChat ? '' : 'd-none d-md-block')}>
                    <ChatWindow/>
                </div>
            </div>
        </div>
    )
}
