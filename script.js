const $ = id => document.getElementById(id);
const video = $('sourceVideo'), canvas = $('previewCanvas'), ctx = canvas.getContext('2d');
const music = $('musicAudio');
let videoURL = null, audioURL = null, duration = 0, trimStart = 0, trimEnd = 0;
let overlay = {text:'', size:48, color:'#ffffff', x:50, y:82, font:'Arial', shadow:true};
let effects = {brightness:100, contrast:100, grayscale:0};
let playing = false, raf = null, segments = [], history = [], future = [], exporting = false;
let splitPoints = [];

function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2400)}
function timeFmt(t){if(!Number.isFinite(t))t=0;return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}.${Math.floor((t%1)*10)}`}
function snapshot(){return JSON.stringify({trimStart,trimEnd,overlay,effects,splitPoints})}
function saveHistory(){history.push(snapshot());if(history.length>60)history.shift();future=[];updateHistoryButtons()}
function restore(s){const d=JSON.parse(s);trimStart=d.trimStart;trimEnd=d.trimEnd;overlay=d.overlay;effects=d.effects;splitPoints=d.splitPoints;syncControls();drawFrame();updateTimeline();updateSegments()}
function undo(){if(!history.length)return;future.push(snapshot());restore(history.pop());updateHistoryButtons()}
function redo(){if(!future.length)return;history.push(snapshot());restore(future.pop());updateHistoryButtons()}
function updateHistoryButtons(){$('undoBtn').disabled=!history.length;$('redoBtn').disabled=!future.length}
function syncControls(){
  $('trimStart').value=trimStart;$('trimEnd').value=trimEnd;
  $('overlayText').value=overlay.text;$('fontSize').value=overlay.size;$('fontSizeVal').textContent=overlay.size+'px';
  $('fontColor').value=overlay.color;$('posX').value=overlay.x;$('posY').value=overlay.y;
  $('posXVal').textContent=overlay.x+'%';$('posYVal').textContent=overlay.y+'%';$('fontFamily').value=overlay.font;$('shadowText').checked=overlay.shadow;
  $('brightness').value=effects.brightness;$('contrast').value=effects.contrast;$('grayscale').value=effects.grayscale;
  $('brightVal').textContent=effects.brightness+'%';$('contrastVal').textContent=effects.contrast+'%';$('grayVal').textContent=effects.grayscale+'%';
}
function filterString(){return `brightness(${effects.brightness}%) contrast(${effects.contrast}%) grayscale(${effects.grayscale}%)`}
function drawFrame(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(video.readyState>=2 && video.videoWidth){ctx.save();ctx.filter=filterString();const scale=Math.min(canvas.width/video.videoWidth,canvas.height/video.videoHeight);const w=video.videoWidth*scale,h=video.videoHeight*scale;ctx.drawImage(video,(canvas.width-w)/2,(canvas.height-h)/2,w,h);ctx.restore();}
  else {ctx.fillStyle='#080d16';ctx.fillRect(0,0,canvas.width,canvas.height)}
  if(overlay.text){ctx.save();ctx.font=`700 ${overlay.size}px "${overlay.font}"`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=overlay.color;if(overlay.shadow){ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=7;ctx.shadowOffsetX=2;ctx.shadowOffsetY=2}ctx.fillText(overlay.text,canvas.width*overlay.x/100,canvas.height*overlay.y/100,canvas.width*.9);ctx.restore()}
}
function updateTimeline(){
  const pct=duration?Math.max(0,Math.min(100,video.currentTime/duration*100)):0;
  $('playhead').style.left=pct+'%';$('seekBar').value=pct;
  $('currentTime').textContent=timeFmt(video.currentTime);$('duration').textContent=timeFmt(duration);
  $('clipDuration').textContent=Math.max(0,trimEnd-trimStart).toFixed(1)+'s';
  $('clipBlock').style.width=(duration?Math.max(1,(trimEnd-trimStart)/duration*100):100)+'%';
  $('clipBlock').style.marginLeft=(duration?trimStart/duration*100:0)+'%';
  $('textBlock').style.width=overlay.text?'100%':'0';$('audioBlock').style.width=audioURL?'100%':'0';
  $('textBlock').textContent=overlay.text?'T  '+overlay.text:'';
  $('timelineName').textContent=$('clipName').value||'Video clip';
}
function updateSegments(){
  $('segmentsInfo').textContent=splitPoints.length?`${splitPoints.length+1} segments created at ${splitPoints.map(timeFmt).join(', ')}.`:'No segments yet. Split the clip at the playhead to create segments.';
  $('segmentsList').innerHTML='';
  const cuts=[0,...splitPoints,duration].filter((v,i,a)=>i===0||v>a[i-1]);
  for(let i=0;i<cuts.length-1;i++){const d=document.createElement('div');d.className='segment-chip';d.innerHTML=`<span>Segment ${i+1}</span><span>${timeFmt(cuts[i])} – ${timeFmt(cuts[i+1])}</span>`;$('segmentsList').appendChild(d)}
}
function tick(){if(!playing)return;if(video.currentTime>=trimEnd){video.pause();playing=false;$('playBtn').textContent='▶';updateTimeline();return}drawFrame();updateTimeline();raf=requestAnimationFrame(tick)}
function togglePlay(){if(!videoURL)return toast('Import a video first');if(playing){video.pause();playing=false;cancelAnimationFrame(raf);$('playBtn').textContent='▶'}else{if(video.currentTime<trimStart||video.currentTime>=trimEnd)video.currentTime=trimStart;video.play().then(()=>{playing=true;$('playBtn').textContent='Ⅱ';tick()}).catch(()=>toast('Your browser could not play this video'))}}
$('videoInput').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;if(videoURL)URL.revokeObjectURL(videoURL);videoURL=URL.createObjectURL(file);video.src=videoURL;video.load();$('statusText').textContent=file.name;$('emptyState').style.display='none';$('clipName').value=file.name.replace(/\.[^.]+$/,'');$('timelineName').textContent=$('clipName').value;video.onloadedmetadata=()=>{duration=video.duration;trimStart=0;trimEnd=duration;$('trimEnd').value=duration.toFixed(1);$('splitBtn').disabled=false;$('statusText').textContent=`${video.videoWidth} × ${video.videoHeight} · ${timeFmt(duration)}`;updateTimeline();drawFrame();saveHistory()};});
$('audioInput').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;if(audioURL)URL.revokeObjectURL(audioURL);audioURL=URL.createObjectURL(file);music.src=audioURL;music.load();$('audioBlock').style.width='100%';toast('Background audio added')});
video.addEventListener('seeked',()=>{drawFrame();updateTimeline()});video.addEventListener('timeupdate',()=>{if(!playing){drawFrame();updateTimeline()}});
$('playBtn').onclick=togglePlay;$('stopBtn').onclick=()=>{video.pause();playing=false;$('playBtn').textContent='▶';video.currentTime=trimStart||0;drawFrame();updateTimeline()};
$('toStart').onclick=()=>{if(videoURL)video.currentTime=trimStart};
$('seekBar').oninput=e=>{if(videoURL)video.currentTime=Number(e.target.value)/100*duration};
$('videoTrack').onclick=e=>{if(!duration)return;const r=e.currentTarget.getBoundingClientRect();video.currentTime=Math.max(0,Math.min(duration,(e.clientX-r.left)/r.width*duration))};
$('textTrack').onclick=()=>{$('overlayText').focus()};
$('applyTrim').onclick=()=>{if(!videoURL)return toast('Import a video first');const s=Number($('trimStart').value),en=Number($('trimEnd').value);if(s<0||en>duration||s>=en)return toast('Enter a valid start and end time');saveHistory();trimStart=s;trimEnd=en;if(video.currentTime<s||video.currentTime>en)video.currentTime=s;updateTimeline();toast('Trim range applied')};
$('splitBtn').onclick=()=>{if(!videoURL)return;const t=video.currentTime;if(t<=0||t>=duration||splitPoints.some(p=>Math.abs(p-t)<.15))return toast('Move the playhead to a new point inside the clip');saveHistory();splitPoints.push(t);splitPoints.sort((a,b)=>a-b);updateSegments();toast('Clip split at '+timeFmt(t))};
function bindRange(id,key,out,suffix='%'){ $(id).addEventListener('input',e=>{overlay[key]=Number(e.target.value);$(out).textContent=overlay[key]+suffix;drawFrame()});$(id).addEventListener('change',saveHistory)}
$('overlayText').oninput=e=>{overlay.text=e.target.value;drawFrame();updateTimeline()};$('overlayText').onchange=saveHistory;
$('fontSize').oninput=e=>{overlay.size=+e.target.value;$('fontSizeVal').textContent=overlay.size+'px';drawFrame()};$('fontSize').onchange=saveHistory;
$('fontColor').oninput=e=>{overlay.color=e.target.value;drawFrame()};$('fontColor').onchange=saveHistory;
$('posX').oninput=e=>{overlay.x=+e.target.value;$('posXVal').textContent=overlay.x+'%';drawFrame()};$('posX').onchange=saveHistory;
$('posY').oninput=e=>{overlay.y=+e.target.value;$('posYVal').textContent=overlay.y+'%';drawFrame()};$('posY').onchange=saveHistory;
$('fontFamily').onchange=e=>{overlay.font=e.target.value;saveHistory();drawFrame()};
$('shadowText').onchange=e=>{overlay.shadow=e.target.checked;saveHistory();drawFrame()};
$('clearText').onclick=()=>{saveHistory();overlay.text='';$('overlayText').value='';drawFrame();updateTimeline()};
[['brightness','brightness','brightVal'],['contrast','contrast','contrastVal'],['grayscale','grayscale','grayVal']].forEach(([id,key,out])=>{$(id).oninput=e=>{effects[key]=+e.target.value;$(out).textContent=effects[key]+'%';drawFrame()};$(id).onchange=saveHistory});
$('resetEffects').onclick=()=>{saveHistory();effects={brightness:100,contrast:100,grayscale:0};syncControls();drawFrame()};
$('videoVolume').oninput=e=>{$('videoVolVal').textContent=e.target.value+'%';video.volume=e.target.value/100};
$('musicVolume').oninput=e=>{$('musicVolVal').textContent=e.target.value+'%';music.volume=e.target.value/100};
$('clipName').oninput=updateTimeline;$('undoBtn').onclick=undo;$('redoBtn').onclick=redo;
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}if(e.code==='Space'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();togglePlay()}});
async function exportVideo(){
  if(!videoURL)return toast('Import a video before exporting');if(exporting)return;
  if(!window.MediaRecorder||!canvas.captureStream)return toast('Video export is not supported in this browser');
  exporting=true;$('exportBtn').disabled=true;$('exportBtn').textContent='Exporting…';
  const wasPlaying=playing;video.pause();playing=false;$('playBtn').textContent='▶';
  const oldTime=video.currentTime;video.currentTime=trimStart;
  await new Promise(resolve=>{if(Math.abs(video.currentTime-trimStart)<.03)resolve();else video.addEventListener('seeked',resolve,{once:true})});
  const canvasStream=canvas.captureStream(30), tracks=[...canvasStream.getVideoTracks()];
  let audioCtx=null, dest=null, videoSource=null, musicSource=null;
  try{
    audioCtx=new (window.AudioContext||window.webkitAudioContext)();dest=audioCtx.createMediaStreamDestination();
    videoSource=audioCtx.createMediaElementSource(video);const vg=audioCtx.createGain();vg.gain.value=video.volume;videoSource.connect(vg).connect(dest);
    if(audioURL){musicSource=audioCtx.createMediaElementSource(music);const mg=audioCtx.createGain();mg.gain.value=music.volume;musicSource.connect(mg).connect(dest);music.currentTime=0;await music.play().catch(()=>{})}
    tracks.push(...dest.stream.getAudioTracks());await audioCtx.resume();
  }catch(err){console.warn('Audio mixing unavailable; exporting video without mixed audio',err)}
  const stream=new MediaStream(tracks);const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'';
  let recorder;try{recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined)}catch(e){toast('Could not start export in this browser');exporting=false;$('exportBtn').disabled=false;$('exportBtn').textContent='Export video';return}
  const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onstop=async()=>{const blob=new Blob(chunks,{type:recorder.mimeType||'video/webm'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=($('clipName').value||'webclip-edit')+'.webm';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);video.pause();music.pause();if(audioCtx)await audioCtx.close().catch(()=>{});video.currentTime=oldTime;exporting=false;$('exportBtn').disabled=false;$('exportBtn').textContent='Export video';toast('Export complete — saved as WebM');};
  recorder.start();let exportRaf;
  const render=()=>{if(video.currentTime>=trimEnd){recorder.stop();cancelAnimationFrame(exportRaf);return}drawFrame();video.currentTime=Math.min(trimEnd,video.currentTime+1/30);exportRaf=requestAnimationFrame(render)};
  video.play().then(()=>{exportRaf=requestAnimationFrame(render)}).catch(()=>{recorder.stop();toast('Could not play the video for export')});
}
$('exportBtn').onclick=exportVideo;
drawFrame();updateHistoryButtons();