// ------- Utilidades -------
function parseU(text, n){
  if(!text || !text.trim()) return null;
  const arr = text.split(/[\s,;]+/)
    .map(x => Number(x))
    .filter(x => Number.isFinite(x));
  if(arr.length === 0) return null;

  if(arr.length < n){
    const last = arr[arr.length-1] ?? 0.5;
    while(arr.length < n){
      arr.push(Math.min(0.9999, Math.max(0.0001, last)));
    }
  }else if(arr.length > n){
    arr.length = n;
  }
  for(let i=0;i<arr.length;i++){
    arr[i] = Math.min(0.9999, Math.max(0.0001, arr[i]));
  }
  return arr;
}

function fmt(x){ return Number.isFinite(x) ? Number(x).toFixed(2) : '—'; }

// ------- Núcleo de simulación -------
function simulate({n, mean, a, b, uArr, uSrv}){
  const Uarr = uArr || Array.from({length:n}, () => Math.random());
  const Usrv = uSrv || Array.from({length:n}, () => Math.random());

  const inter = Uarr.map(U => -mean * Math.log(U));
  const llegada = [];
  let acc = 0; inter.forEach(t => { acc += t; llegada.push(acc); });

  const servicio = Usrv.map(U => a + (b - a) * U);

  const inicio = [], fin = [], espera = [], tis = [];
  let finPrev = 0;
  for(let i=0;i<n;i++){
    const ini = Math.max(llegada[i], finPrev);
    const end = ini + servicio[i];
    const wait = ini - llegada[i];
    inicio.push(ini); fin.push(end); espera.push(wait); tis.push(wait + servicio[i]);
    finPrev = end;
  }

  const avgWait = espera.reduce((a,x)=>a+x,0)/n;
  const totalSrv = servicio.reduce((a,x)=>a+x,0);
  const horizon = fin[n-1] - llegada[0];
  const util = horizon > 0 ? totalSrv / horizon : 0;

  return {Uarr, Usrv, inter, llegada, servicio, inicio, fin, espera, tis, avgWait, util, horizon};
}

// ------- Renderizado -------
function render(res){
  const thead = document.querySelector('#table thead');
  const tbody = document.querySelector('#table tbody');
  thead.innerHTML = `<tr>
    <th>Cliente</th>
    <th>U (llegada)</th>
    <th>Interarribo T</th>
    <th>Llegada</th>
    <th>U (servicio)</th>
    <th>Servicio S</th>
    <th>Inicio</th>
    <th>Fin</th>
    <th>Espera</th>
    <th>Tiempo en sistema</th>
  </tr>`;
  tbody.innerHTML = res.llegada.map((_,i)=>`
    <tr>
      <td style="text-align:left">${i+1}</td>
      <td>${fmt(res.Uarr[i])}</td>
      <td>${fmt(res.inter[i])}</td>
      <td>${fmt(res.llegada[i])}</td>
      <td>${fmt(res.Usrv[i])}</td>
      <td>${fmt(res.servicio[i])}</td>
      <td>${fmt(res.inicio[i])}</td>
      <td>${fmt(res.fin[i])}</td>
      <td>${fmt(res.espera[i])}</td>
      <td>${fmt(res.tis[i])}</td>
    </tr>
  `).join('');

  document.getElementById('kpiWait').textContent = fmt(res.avgWait);
  document.getElementById('kpiUtil').textContent = res.util>0 ? (res.util*100).toFixed(1)+"%" : '—';
  document.getElementById('kpiTime').textContent = fmt(res.horizon);
  document.getElementById('results').style.display = 'block';

  // ==== Procedimiento con LaTeX (MathJax) ====
  const mean = parseFloat(document.getElementById('mean').value);
  const a = parseFloat(document.getElementById('a').value);
  const b = parseFloat(document.getElementById('b').value);

  const lines = [];
  lines.push('<h3 style="margin:14px 0 6px">Procedimiento del cálculo (paso a paso)</h3>');
  lines.push('<p>Usamos las fórmulas:</p>');
  lines.push('\\[ T = -\\lambda\\,\\ln(U), \\quad S = a + (b-a)\\,U \\]');

  for(let i=0;i<res.llegada.length;i++){
    const idx=i+1;
    const uA=res.Uarr[i], uS=res.Usrv[i];
    const T=res.inter[i], L=res.llegada[i], S=res.servicio[i];
    const Ini=res.inicio[i], Fin=res.fin[i], W=res.espera[i], TIS=res.tis[i];
    const prevL=i>0? res.llegada[i-1] : 0;
    const prevF=i>0? res.fin[i-1] : 0;
    lines.push('<details open><summary><b>Cliente '+idx+'</b></summary>');
    lines.push('\\[ T_{'+idx+'} = -\\lambda\\,\\ln(U_{'+idx+'}) = -(' + fmt(mean) + ')\\,\\ln(' + fmt(uA) + ') = ' + fmt(T) + '\\ \\text{ min} \\]');
    lines.push('\\[ \\text{Llegada}_{'+idx+'} = \\text{Llegada}_{'+(i)+"} + T_{"+idx+'} = ' + fmt(prevL) + ' + ' + fmt(T) + ' = ' + fmt(L) + '\\ \\text{ min} \\]');
    lines.push('\\[ S_{'+idx+'} = a + (b-a)U_{'+idx+'} = ' + fmt(a) + ' + (' + fmt(b) + ' - ' + fmt(a) + ')(' + fmt(uS) + ') = ' + fmt(S) + '\\ \\text{ min} \\]');
    lines.push('\\[ \\text{Inicio}_{'+idx+'} = \\max( \\text{Llegada}_{'+idx+'} , \\text{Fin}_{'+(i)+'} ) = \\max(' + fmt(L) + ',' + fmt(prevF) + ') = ' + fmt(Ini) + '\\ \\text{ min} \\]');
    lines.push('\\[ \\text{Fin}_{'+idx+'} = \\text{Inicio}_{'+idx+'} + S_{'+idx+'} = ' + fmt(Ini) + ' + ' + fmt(S) + ' = ' + fmt(Fin) + '\\ \\text{ min} \\]');
    lines.push('\\[ \\text{Espera}_{'+idx+'} = \\text{Inicio}_{'+idx+'} - \\text{Llegada}_{'+idx+'} = ' + fmt(Ini) + ' - ' + fmt(L) + ' = ' + fmt(W) + '\\ \\text{ min} \\]');
    lines.push('\\[ \\text{TIS}_{'+idx+'} = \\text{Espera}_{'+idx+'} + S_{'+idx+'} = ' + fmt(W) + ' + ' + fmt(S) + ' = ' + fmt(TIS) + '\\ \\text{ min} \\]');
    lines.push('</details>');
  }

  const sumW = res.espera.reduce((a,x)=>a+x,0);
  const sumS = res.servicio.reduce((a,x)=>a+x,0);
  const lastFin = res.fin[res.fin.length-1];
  const firstArr = res.llegada[0];
  lines.push('\\[ \\text{Espera promedio} = \\frac{\\sum_i \\text{Espera}_i}{n} = \\frac{'+ fmt(sumW) +'}{'+ res.espera.length +'} = '+ fmt(res.avgWait) +'\\ \\text{ min} \\]');
  lines.push('\\[ \\text{Ocupación aprox.} = \\frac{\\sum_i S_i}{ \\text{Fin}_\\text{último} - \\text{Llegada}_1 } = \\frac{'+ fmt(sumS) +'}{'+ fmt(lastFin) +' - '+ fmt(firstArr) +'} = '+ (res.util*100).toFixed(1) +'\\% \\]');

  const stepsEl = document.getElementById('steps');
  stepsEl.innerHTML = lines.join('\n');
  if(window.MathJax && window.MathJax.typesetPromise){
    MathJax.typesetPromise([stepsEl]);
  }
}

// ------- Control -------
function runSim(){
  const n = Math.max(1, parseInt(document.getElementById('n').value || '6', 10));
  const mean = parseFloat(document.getElementById('mean').value || '4');
  const a = parseFloat(document.getElementById('a').value || '2');
  const b = parseFloat(document.getElementById('b').value || '5');
  const uArr = parseU(document.getElementById('u_arr').value, n);
  const uSrv = parseU(document.getElementById('u_srv').value, n);

  const res = simulate({n, mean, a, b, uArr, uSrv});
  window.__lastRes = res;
  render(res);
}

document.getElementById('run').addEventListener('click', runSim);
document.getElementById('demo').addEventListener('click', ()=>{
  document.getElementById('n').value = 5;
  document.getElementById('mean').value = 4;
  document.getElementById('a').value = 2;
  document.getElementById('b').value = 5;
  document.getElementById('u_arr').value = '0.1, 0.2, 0.3, 0.4, 0.5,';
  document.getElementById('u_srv').value = '0.1, 0.2, 0.3, 0.4, 0.5,';
  runSim();
});

// Simulación inicial
runSim();
