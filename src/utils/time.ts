// Format thêm 0 bên trái để giờ, phút, giây đều có 2 số
const pad= (n: number)=> String(n).padStart(2, "0");

// Ngày giờ theo múi thời gian của người dùng
export function nowUTC(): string{
    const d= new Date();
    return `${d.getUTCFullYear()}-${d.getUTCMonth()+1}-${d.getUTCDate()} `
        + `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
}

// Tách ngày giờ server trả về
export function parseServerTime(value? : string): Date | null{
    if(!value) return null;
    const [date, time= ""]= value.split(" ");
    const [year, month, day]= date.split("-").map(Number);
    const [hour, minute, second]= time.split(":").map(Number);
    const d= new Date(Date.UTC(year, month-1, day, hour, minute, second || 0));
    return isNaN(d.getTime()) ? null : d;
}

// Format hiển thị ngày giờ cho giao diện: 10:29 11/12/2026
export function formatMessageTime(value?: string): string{
    const d= parseServerTime(value);
    if(!d) return "";
    return `${pad(d.getHours())}:${pad(d.getMinutes())} `
        + `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`
}

// Format thời gian tin nhắn gừi đến cho sidebar
export function formatSidebarTime(value?: string, now: number= Date.now()): string {
    if(!value) return "";
    const d= parseServerTime(value);
    if(!d) return "";
    
    const minutes= Math.floor((now - d.getTime()) / 60000);
    if(minutes<1){
        return "Vừa gửi";
    }
    if(minutes<60){
        return `${minutes} phút trước`;
    }

    const hours= Math.floor(minutes/60);
    if(hours<24){
        return `${hours} giờ trước`;
    }

    const days= Math.floor(hours/24);
    if(days<30){
        return `${days} ngày trước`;
    }
    if(days<365){
        return `${Math.min(Math.floor(days/30), 11)} tháng trước`;
    }
    if(days>=365){
        return `${Math.floor(days/365)} năm trước`
    }
}