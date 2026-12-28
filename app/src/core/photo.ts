// Bound the declared raster before passing a local file to the browser decoder.
// Reject animation, incomplete headers and unsupported encodings.
export function photoType(raw:ArrayBuffer){
  const view=new DataView(raw);
  const byte=(p:number)=>view.getUint8(p);
  const tag=(p:number)=>String.fromCharCode(byte(p),byte(p+1),byte(p+2),byte(p+3));
  const little24=(p:number)=>view.getUint16(p,true)+65536*byte(p+2);
  function check(w:number,h:number,mime:string){
    if(Math.min(w,h)<64||Math.max(w,h)>32768||w*h>32000000)throw Error('Image dimensions');
    return mime;
  }
  if(view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a&&tag(12)==='IHDR'&&view.getUint32(8)===13){
    for(let p=33;p+12<=raw.byteLength;p+=view.getUint32(p)+12){
      if(tag(p+4)==='acTL')throw Error('Animated PNG');
      if(tag(p+4)==='IDAT')return check(view.getUint32(16),view.getUint32(20),'image/png');
    }
  }
  if(tag(0)==='RIFF'&&tag(8)==='WEBP'){
    if(tag(12)==='VP8X'&&!(byte(20)&2))return check(1+little24(24),1+little24(27),'image/webp');
    if(tag(12)==='VP8L'&&byte(20)===47){
      const dim=view.getUint32(21,true);
      return check(1+(dim&16383),1+((dim>>>14)&16383),'image/webp');
    }
    if(tag(12)==='VP8 '&&little24(23)===0x2a019d)
      return check(view.getUint16(26,true)&16383,view.getUint16(28,true)&16383,'image/webp');
  }
  if(view.getUint16(0)===0xffd8){
    let p=2;
    while(byte(p)===255){
      while(byte(p)===255)p++;
      const marker=byte(p++),length=view.getUint16(p);
      if(length<2||p+length>raw.byteLength||marker===218||marker===217)break;
      if([192,193,194].includes(marker)&&length>=8)
        return check(view.getUint16(p+5),view.getUint16(p+3),'image/jpeg');
      p+=length;
    }
  }
  throw Error('Unsupported image');
}
