const panel=document.querySelector('#viewer');
for(const link of document.querySelectorAll('.launch, a[href="observatory-scene/"]')){
 link.onclick=e=>{
 if(e.ctrlKey||e.metaKey)return;
 e.preventDefault();
 const frame=document.createElement('iframe');
 frame.title=link.textContent;
 frame.src=link.href;
 panel.append(frame);
 panel.showModal();
 }
}
panel.querySelector('button').onclick=()=>panel.close();
panel.onclose=()=>panel.querySelector('iframe')?.remove();
