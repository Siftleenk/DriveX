import {FilesetResolver,HandLandmarker} from '@mediapipe/tasks-vision';
export async function startHands(video:HTMLVideoElement,on:(angle:number|null)=>void){
  video.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:640,height:480}});
  await video.play();
  const files=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
  const model=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:2});
  let last=-1;
  const loop=()=>{
    if(video.currentTime!==last){last=video.currentTime;
      const h=model.detectForVideo(video,performance.now()).landmarks;
      if(h.length===2){
        const[l,r]=h.map(p=>({x:(1-p[9].x)*video.videoWidth,y:p[9].y*video.videoHeight})).sort((a,b)=>a.x-b.x);
        on(Math.atan2(r.y-l.y,r.x-l.x));
      }else on(null);
    }
    requestAnimationFrame(loop);
  };loop();
}
