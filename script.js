
/* ---------- helpers de avaliação ---------- */

function nivel(valor,minIdeal){
    if(valor < minIdeal*0.4) return "vermelho";
    if(valor < minIdeal*0.7) return "laranja";
    if(valor < minIdeal) return "amarelo";
    return "verde";
}

const corNivel = {
    verde:"var(--green)",
    amarelo:"var(--amber)",
    laranja:"#C9701E",
    vermelho:"var(--red)"
};

const tagClasse = {
    verde:"verde",
    amarelo:"amarelo",
    laranja:"amarelo",
    vermelho:"vermelho"
};

const tagTexto = {
    verde:"IDEAL",
    amarelo:"ATENÇÃO",
    laranja:"ALERTA",
    vermelho:"CRÍTICO"
};

function aplicarSensor(prefixo, valor, minIdeal, maxEscala){
    const n = nivel(valor, minIdeal);
    const pct = Math.min(100, (valor / maxEscala) * 100);

    document.getElementById("marker"+prefixo).style.left = pct+"%";
    document.getElementById("marker"+prefixo).style.background = corNivel[n];
    document.getElementById("fill"+prefixo).style.width = Math.min(100,(minIdeal/maxEscala)*100)+"%";

    const tag = document.getElementById("tag"+prefixo);
    tag.textContent = tagTexto[n];
    tag.className = "tag "+tagClasse[n];

    return n;
}

/* ---------- histórico para o gráfico ---------- */

const historico = [];
const MAX_PONTOS = 24;

function desenharGrafico(){
    const svg = document.getElementById("chartSvg");
    const w = 760, h = 200, pad = 18;

    if(historico.length < 2){
        svg.innerHTML = "";
        return;
    }

    const max = 100, min = 0;
    const step = (w - pad*2) / (MAX_PONTOS - 1);
    const startX = w - pad - (historico.length-1)*step;

    const pontos = historico.map((v,i)=>{
        const x = startX + i*step;
        const y = pad + (1 - (v-min)/(max-min)) * (h - pad*2);
        return [x,y];
    });

    const linha = pontos.map((p,i)=> (i===0?"M":"L")+p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");
    const area = linha + ` L${pontos[pontos.length-1][0].toFixed(1)},${h-pad} L${pontos[0][0].toFixed(1)},${h-pad} Z`;

    const yIdeal = pad + (1 - (60-min)/(max-min)) * (h - pad*2);

    svg.innerHTML = `
        <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#1C7C4D" stop-opacity="0.18"/>
                <stop offset="100%" stop-color="#1C7C4D" stop-opacity="0"/>
            </linearGradient>
        </defs>
        <line x1="${pad}" y1="${yIdeal.toFixed(1)}" x2="${w-pad}" y2="${yIdeal.toFixed(1)}" stroke="#D98E2E" stroke-width="1.5" stroke-dasharray="4 5" opacity="0.55"/>
        <path d="${area}" fill="url(#areaGrad)"/>
        <path d="${linha}" fill="none" stroke="#1C7C4D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        ${pontos.map((p,i)=> i===pontos.length-1 ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5" fill="#1C7C4D"/>` : "").join("")}
    `;
}

/* ---------- loop principal ---------- */

function atualizar(){

    const umidade = Math.floor(Math.random()*60)+30;
    const N = Math.floor(Math.random()*150);
    const P = Math.floor(Math.random()*80);
    const K = Math.floor(Math.random()*200);

    document.getElementById("umidade").innerHTML = umidade+"<span>%</span>";
    document.getElementById("umidadeDetalhe").innerHTML = umidade+"<small> %</small>";
    document.getElementById("nitrogenio").innerHTML = N+"<small> mg/kg</small>";
    document.getElementById("fosforo").innerHTML = P+"<small> mg/kg</small>";
    document.getElementById("potassio").innerHTML = K+"<small> mg/kg</small>";

    const nU = aplicarSensor("Umidade", umidade, 60, 100);
    const nN = aplicarSensor("N", N, 100, 150);
    const nP = aplicarSensor("P", P, 40, 80);
    const nK = aplicarSensor("K", K, 120, 200);

    historico.push(umidade);
    if(historico.length > MAX_PONTOS) historico.shift();
    desenharGrafico();

    const niveis = [
        {nome:"Umidade do solo", n:nU},
        {nome:"Nitrogênio (N)", n:nN},
        {nome:"Fósforo (P)", n:nP},
        {nome:"Potássio (K)", n:nK},
    ];

    const comProblema = niveis.filter(x=>x.n!=="verde");
    const area = document.getElementById("alertas");
    const statusGeral = document.getElementById("statusGeral");
    const statusRing = document.getElementById("statusRing");
    const statusIcon = document.getElementById("statusIcon");
    const problema = document.getElementById("problema");

    if(comProblema.length===0){

        area.innerHTML = `<div class="alert-row ok"><span class="dot"></span>Todos os parâmetros estão dentro da faixa ideal.</div>`;

        statusGeral.textContent = "Saudável";
        statusGeral.style.color = "var(--green)";
        statusRing.style.background = "var(--green)";
        statusIcon.innerHTML = '<path d="M20 6 9 17l-5-5"/>';
        problema.textContent = "Todos os parâmetros dentro da faixa ideal.";

    }else{

        area.innerHTML = comProblema.map(x=>{
            const classe = tagClasse[x.n]==="vermelho" ? "vermelho" : "amarelo";
            return `<div class="alert-row ${classe}"><span class="dot"></span>${x.nome} — nível ${tagTexto[x.n].toLowerCase()}</div>`;
        }).join("");

        let pior = "amarelo";
        if(comProblema.some(x=>x.n==="vermelho")) pior = "vermelho";
        else if(comProblema.some(x=>x.n==="laranja")) pior = "laranja";

        if(pior==="vermelho"){
            statusGeral.textContent = "Crítico";
            statusGeral.style.color = "var(--red)";
            statusRing.style.background = "var(--red)";
            statusIcon.innerHTML = '<path d="M12 9v4M12 17h.01M10.3 3.9 2.6 17.5A1.8 1.8 0 0 0 4.2 20h15.6a1.8 1.8 0 0 0 1.6-2.5L13.7 3.9a1.8 1.8 0 0 0-3.4 0Z"/>';
        }else if(pior==="laranja"){
            statusGeral.textContent = "Alerta";
            statusGeral.style.color = "#C9701E";
            statusRing.style.background = "#C9701E";
            statusIcon.innerHTML = '<path d="M12 9v4M12 17h.01M10.3 3.9 2.6 17.5A1.8 1.8 0 0 0 4.2 20h15.6a1.8 1.8 0 0 0 1.6-2.5L13.7 3.9a1.8 1.8 0 0 0-3.4 0Z"/>';
        }else{
            statusGeral.textContent = "Atenção";
            statusGeral.style.color = "var(--amber)";
            statusRing.style.background = "var(--amber)";
            statusIcon.innerHTML = '<path d="M12 8v5M12 17h.01"/><circle cx="12" cy="12" r="9"/>';
        }

        problema.textContent = "Existem parâmetros fora da faixa ideal — veja os alertas abaixo.";
    }

    document.getElementById("hora").textContent = new Date().toLocaleTimeString('pt-BR');
}

setInterval(atualizar, 2000);
atualizar();
