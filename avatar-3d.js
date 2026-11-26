/* CONECTA+ · Avatar 3D demostrativo. Las animaciones no son señas LSP validadas. */
(function(){
  const host=document.getElementById('avatar3d-canvas');
  if(!host || !window.THREE) { if(host) host.textContent='No se pudo cargar el motor 3D. Comprueba tu conexión a internet y vuelve a abrir esta página.'; return; }
  const THREE=window.THREE;
  const scene=new THREE.Scene(); scene.background=new THREE.Color(0xeaf1ff);
  const camera=new THREE.PerspectiveCamera(32,1,.1,100); camera.position.set(0,1.35,6.9);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false}); renderer.setPixelRatio(Math.min(devicePixelRatio||1,2)); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffffff,0x9ba9c5,2.0));
  const key=new THREE.DirectionalLight(0xffffff,2.1); key.position.set(-3,5,5); key.castShadow=true; scene.add(key);
  const fill=new THREE.DirectionalLight(0x9bbcff,1.1); fill.position.set(4,2,-3); scene.add(fill);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(2.4,64),new THREE.MeshStandardMaterial({color:0xdbe7fb,roughness:.9})); floor.rotation.x=-Math.PI/2; floor.position.y=-1.55; floor.receiveShadow=true; scene.add(floor);
  const rig=new THREE.Group(); scene.add(rig);
  const mat=(color,rough=.75)=>new THREE.MeshStandardMaterial({color,roughness:rough});
  const skin=mat(0xc98f6d), shirt=mat(0x315bd2), dark=mat(0x23334e), white=mat(0xffffff), hair=mat(0x263247);
  function sphere(parent,r,pos,material,scale){const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,18),material);m.position.set(...pos);if(scale)m.scale.set(...scale);m.castShadow=true;parent.add(m);return m;}
  function limb(parent,a,b,r1,r2,material){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(B,A);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),16),material);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;parent.add(m);return m;}
  // torso, neck and head
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.85,8,18),shirt);torso.position.set(0,-.55,0);torso.castShadow=true;rig.add(torso);
  sphere(rig,.17,[0,.13,0],skin,[.9,1.1,.9]);
  sphere(rig,.48,[0,.78,0],skin,[.82,1.08,.78]);
  sphere(rig,.49,[0,1.04,-.08],hair,[.84,.62,.82]);
  // face details
  sphere(rig,.045,[-.16,.84,.365],dark,[1,.7,.45]);sphere(rig,.045,[.16,.84,.365],dark,[1,.7,.45]);
  sphere(rig,.035,[0,.69,.39],mat(0x9e5f50),[.7,.55,.45]);
  const smile=new THREE.Mesh(new THREE.TorusGeometry(.095,.012,8,24,Math.PI),mat(0x7f4141));smile.position.set(0,.64,.38);smile.rotation.z=Math.PI;rig.add(smile);
  // shoulders and articulated upper/lower arms, with palms and five fingers each
  const arms=[];
  function makeArm(side){
    const shoulder=new THREE.Group();shoulder.position.set(side*.43,.02,0);rig.add(shoulder);
    sphere(shoulder,.19,[0,0,0],shirt);
    limb(shoulder,[0,0,0],[side*.05,-.48,.02],.13,.105,shirt);
    const elbow=new THREE.Group();elbow.position.set(side*.05,-.48,.02);shoulder.add(elbow);
    sphere(elbow,.105,[0,0,0],skin);
    limb(elbow,[0,0,0],[side*.02,-.43,.06],.09,.075,skin);
    const wrist=new THREE.Group();wrist.position.set(side*.02,-.43,.06);elbow.add(wrist);
    const palm=new THREE.Group();wrist.add(palm);
    sphere(palm,.14,[0,-.08,.02],skin,[.83,1.15,.48]);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.065; const len=[.19,.25,.27,.22][i];
      limb(palm,[x,-.13,.035],[x,-.13-len,.04],.027,.022,skin);
      sphere(palm,.024,[x,-.13-len,.04],skin);
    }
    limb(palm,[side*.10,-.04,.03],[side*.22,-.17,.08],.04,.03,skin);
    arms.push({shoulder,elbow,wrist,palm,side});
  }
  makeArm(-1);makeArm(1);
  // lower body hint
  limb(rig,[-.22,-1.12,0],[-.25,-1.55,0],.16,.13,dark);limb(rig,[.22,-1.12,0],[.25,-1.55,0],.16,.13,dark);
  const state={playing:false,t:0,duration:2.8,speed:1,mode:'rest',drag:false,lastX:0,rot:0};
  function resize(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(host);resize();
  host.addEventListener('pointerdown',e=>{state.drag=true;state.lastX=e.clientX;host.setPointerCapture(e.pointerId)});
  host.addEventListener('pointermove',e=>{if(state.drag){state.rot+=(e.clientX-state.lastX)*.008;state.lastX=e.clientX;}});
  host.addEventListener('pointerup',()=>state.drag=false);host.addEventListener('pointercancel',()=>state.drag=false);
  host.addEventListener('wheel',e=>{e.preventDefault();camera.position.z=THREE.MathUtils.clamp(camera.position.z+e.deltaY*.004,5.2,9)}, {passive:false});
  function pose(t){
    const wave=state.mode==='wave'; const thanks=state.mode==='thanks'; const help=state.mode==='help';
    arms.forEach(a=>{const s=a.side; if(wave&&s===1){a.shoulder.rotation.z=-.85+Math.sin(t*7)*.38;a.elbow.rotation.z=-.65+Math.sin(t*7+.7)*.28;a.wrist.rotation.x=-.25;} else if(thanks&&s===1){a.shoulder.rotation.z=-.42;a.elbow.rotation.z=-.55;a.wrist.rotation.x=.35;} else if(help){a.shoulder.rotation.z=s===1?-.28:.28;a.elbow.rotation.z=s===1?-.22:.22;} else {a.shoulder.rotation.z=s*.10;a.elbow.rotation.z=0;a.wrist.rotation.x=0;}});
    rig.rotation.y=state.rot+Math.sin(t*.7)*.035;
  }
  function animate(now){requestAnimationFrame(animate);const t=now/1000;if(state.playing){state.t+=.016*state.speed;if(state.t>state.duration){state.playing=false;document.getElementById('avatar3d-status').textContent='Demostración finalizada. Recuerda: es una animación ilustrativa, no una traducción LSP.';}}
    pose(state.playing?state.t:0);renderer.render(scene,camera);
  }requestAnimationFrame(animate);
  const textBox=document.getElementById('avatar-text'),status=document.getElementById('avatar3d-status');
  function play(){const value=(textBox.value||'').trim().toLocaleLowerCase('es');if(!value){status.textContent='Escribe una palabra o selecciona un ejemplo para comenzar.';textBox.focus();return;}
    state.mode=/gracias/.test(value)?'thanks':/ayuda/.test(value)?'help':/hola|buenos/.test(value)?'wave':'rest';state.t=0;state.duration=3.2;state.playing=true;
    status.textContent='Reproduciendo una pose ilustrativa para «'+textBox.value.trim()+'». No corresponde a una seña LSP validada.';
  }
  document.getElementById('avatar3d-play').addEventListener('click',play);
  document.querySelectorAll('.avatar-preset').forEach(b=>b.addEventListener('click',()=>{textBox.value=b.dataset.text;play()}));
  document.getElementById('avatar-speed').addEventListener('input',e=>state.speed=Number(e.target.value));
  document.getElementById('avatar-reset').addEventListener('click',()=>{state.rot=0;camera.position.set(0,1.35,6.9);camera.lookAt(0,0,0)});
})();
