// Give a familiar starting point without limiting the player's full-corpus answers.
export const classics=['明月松间照','海上生明月','月落乌啼霜满天','月出惊山鸟','江清月近人','山衔好月来','月是故乡明','举杯邀明月','春眠不觉晓','春风又绿江南岸','夜来风雨声','空山新雨后','人闲桂花落','白日依山尽','黄河入海流','两个黄鹂鸣翠柳','白云生处有人家','葡萄美酒夜光杯'];
export function familiarFirst(rows){return rows.slice().sort((a,b)=>{const i=classics.indexOf(a.text),j=classics.indexOf(b.text);return (i<0?10000:i)-(j<0?10000:j)||a.text.localeCompare(b.text,'zh-CN')})}
