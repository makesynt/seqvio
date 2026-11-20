import React from 'react';
import {WhiteboardScene,DrawShape,DrawText,Hand,excalidrawTheme} from '@seqvio/whiteboard';

// Local asset for s11-02: 279.166667–290.466667s, exactly 339 frames.
// The video is shown with object-fit: cover inside a 1560x585 card.
// Keep the complete drawing within source y=190..890 (the visible 720px band).
// These are sentence-internal editorial draw beats, not claimed word timestamps.
const ink='#24233E',purple='#826ADF',lime='#E0FA83',paper='#F0EEE8';
const theme={...excalidrawTheme,colors:{ink,accent:purple,accent2:lime,muted:purple,surface:paper,cta:purple,background:paper},strokeWidth:4,strokeWidthBold:5,penSize:32};
export default function SeqvioFlow(){
 return <WhiteboardScene width={1920} height={1080} background={paper} texture="none" theme={theme} singlePen={true}>
  <DrawShape type="rounded-rectangle" position={{x:530,y:210}} size={{width:860,height:140}} borderRadius={36} strokeColor={ink} fillColor={lime} fillStyle="solid" start={0} duration={20}/>
  <DrawText text="ExplanationBeat" font="Virgil" fontSize={68} position={{x:960,y:305}} align="center" strokeColor={ink} start={20} duration={39}/>
  <DrawShape type="arrow" from={{x:800,y:368}} to={{x:540,y:443}} strokeColor={purple} strokeWidth={5} start={59} duration={15}/>
  <DrawShape type="circle" position={{x:535,y:515}} size={112} strokeColor={purple} strokeWidth={5} start={74} duration={19}/>
  <DrawShape type="circle" position={{x:535,y:515}} size={54} strokeColor={purple} strokeWidth={4} start={93} duration={10}/>
  <DrawText text="视觉目标" font="Long Cang" fontSize={62} position={{x:535,y:640}} align="center" strokeColor={ink} start={103} duration={22}/>
  <DrawShape type="arrow" from={{x:1120,y:368}} to={{x:1370,y:443}} strokeColor={purple} strokeWidth={5} start={125} duration={15}/>
  <DrawShape type="line" from={{x:1245,y:511}} to={{x:1275,y:511}} strokeColor={purple} strokeWidth={6} start={140} duration={4}/>
  <DrawShape type="line" from={{x:1275,y:511}} to={{x:1315,y:433}} strokeColor={purple} strokeWidth={6} start={144} duration={6}/>
  <DrawShape type="line" from={{x:1315,y:433}} to={{x:1370,y:590}} strokeColor={purple} strokeWidth={6} start={150} duration={8}/>
  <DrawShape type="line" from={{x:1370,y:590}} to={{x:1425,y:466}} strokeColor={purple} strokeWidth={6} start={158} duration={7}/>
  <DrawShape type="line" from={{x:1425,y:466}} to={{x:1465,y:511}} strokeColor={purple} strokeWidth={6} start={165} duration={5}/>
  <DrawShape type="line" from={{x:1465,y:511}} to={{x:1500,y:511}} strokeColor={purple} strokeWidth={6} start={170} duration={4}/>
  <DrawText text="SoundCue" font="Virgil" fontSize={64} position={{x:1370,y:640}} align="center" strokeColor={ink} start={174} duration={25}/>
  <DrawShape type="arrow" from={{x:535,y:677}} to={{x:535,y:728}} strokeColor={ink} strokeWidth={4} start={199} duration={9}/>
  <DrawShape type="arrow" from={{x:1370,y:677}} to={{x:1370,y:728}} strokeColor={ink} strokeWidth={4} start={208} duration={9}/>
  <DrawText text="计划" font="Long Cang" fontSize={64} position={{x:535,y:818}} align="center" strokeColor={ink} start={217} duration={15}/>
  <DrawShape type="arrow" from={{x:668,y:790}} to={{x:828,y:790}} strokeColor={purple} strokeWidth={5} start={232} duration={9}/>
  <DrawText text="校验" font="Long Cang" fontSize={64} position={{x:960,y:818}} align="center" strokeColor={ink} start={241} duration={15}/>
  <DrawShape type="arrow" from={{x:1090,y:790}} to={{x:1230,y:790}} strokeColor={purple} strokeWidth={5} start={256} duration={9}/>
  <DrawText text="解析" font="Long Cang" fontSize={64} position={{x:1370,y:818}} align="center" strokeColor={ink} start={265} duration={15}/>
  <DrawShape type="underline" position={{x:1280,y:851}} size={185} strokeColor={purple} strokeWidth={6} start={280} duration={9}/>
  <Hand action="write" follow={true} visible={true} size={32}/>
 </WhiteboardScene>;
}
export const meta={duration:339,fps:30,width:1920,height:1080};
