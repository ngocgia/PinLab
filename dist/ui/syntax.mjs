import {esc as escape} from './common.mjs'
export function syntax(s){
  const re=/(\/\/.*|^;.*|".*?"|<[^>\n]+>|#include|\b(?:constexpr|int|void|return|if|for|uint8_t|uint16_t|size_t|false|true|const|static|PROGMEM)\b|\b(?:0x[0-9a-fA-F]+|\d+|SPI_MODE[03])\b|^\[.*?\])/gm
  return s.split(re).map((part,i)=>{
    if(i%2===0)return escape(part)
    const cls=/^(\/\/|;)/.test(part)?'comment':/^[<"]/.test(part)?'str':/^(\d|SPI_MODE)/.test(part)?'num':'kw'
    return '<span class="'+cls+'">'+escape(part)+'</span>'
  }).join('')
}
